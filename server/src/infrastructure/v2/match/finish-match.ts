import { scoringTransaction } from "../transaction";
import type { Knex } from "knex";
import type { MatchScheduleModel } from "@musthida/scoring-entities";
import type { FinishMatch } from "../../../application/v2/match/finish-match";
import { ApiError } from "../../../domain/v2/contracts";
import { finishMatchResult } from "../../../domain/v2/finish-match";
import { databaseError } from "../../../shared/v2/errors";
import type { AuditWriter } from "../audit";

/** Detect the optional metadata version that projects feeder winners within the commit. */
async function usesPeerProgression(trx: Knex.Transaction): Promise<boolean> {
  const probe = await trx.raw(
    "SELECT to_regclass('log_service_peer_local_control') IS NOT NULL AS installed",
  );
  if (!probe.rows[0]?.installed) return false;
  const result = await trx.raw(`
    SELECT EXISTS(
      SELECT 1 FROM log_service_peer_local_control WHERE singleton AND enabled
    ) AND (SELECT max(version)>=3 FROM log_service_peer_schema) AS enabled
  `);
  return result.rows[0]?.enabled === true;
}

/** Save a finish result and its next-corner assignment with the same transaction and audit. */
export function createFinishMatch(db: Knex, audit: AuditWriter): FinishMatch {
  return async (input, context) => {
    const id = input.match_schedule_id;
    try {
      return await scoringTransaction(db, async trx => {
        const scope = await trx("match_schedule").where({ id }).first("events_id");
        if (!scope) throw new ApiError(404, "NOT_FOUND", "Match not found.");
        // Match workflows share this lock so finish and start serialize within an event.
        await trx("events").where({ id: scope.events_id }).forUpdate().first("id");
        const before = await trx("match_schedule").where({ id, events_id: scope.events_id })
          .forUpdate().first<MatchScheduleModel>();
        if (!before) throw new ApiError(404, "NOT_FOUND", "Match not found.");
        const result = finishMatchResult(before, input);
        const metadata = { updated_at: Date.now(), updated_by: context.actor_id };
        const nextId = before.next_match_schedule_id;
        const nextCorner = before.next_corner;
        const projectNext = await usesPeerProgression(trx);
        if (nextId) {
          if (nextId === id || (nextCorner !== "red" && nextCorner !== "blue"))
            throw new ApiError(409, "INVALID_BRACKET", "The next match reference is invalid.");
          const next = await trx("match_schedule").where({ id: nextId }).forUpdate().first<MatchScheduleModel>();
          if (!next || next.events_id !== before.events_id || next.weight_id !== before.weight_id ||
              next.pool !== before.pool || next.schedule_type !== before.schedule_type)
            throw new ApiError(409, "INVALID_BRACKET", "The next match must belong to the same bracket.");
          if (!projectNext) {
            const changes = { [nextCorner + "_corner"]: result.winner, ...metadata };
            await trx("match_schedule").where({ id: nextId }).update(changes);
            await audit.success(trx, "match_schedule", nextId, "update", {
              action: "finish_match_advancement", source_match_schedule_id: id,
              before: next, after: { ...next, ...changes },
            }, context);
          }
        }
        await trx("match_schedule").where({ id }).update({
          ...result, properties: JSON.stringify(result.properties), ...metadata,
        });
        await audit.success(trx, "match_schedule", id, "update", {
          action: "finish_match", before, after: { ...before, ...result, ...metadata },
        }, context);
        return { id, status: result.status, winner: result.winner,
          next_match_schedule_id: nextId, next_corner: nextCorner };
      }, "execution");
    } catch (error) {
      const mapped = databaseError(error);
      await audit.failure("match_schedule", id, "update", {
        action: "finish_match", attempted: input,
      }, context, mapped.code);
      throw mapped;
    }
  };
}
