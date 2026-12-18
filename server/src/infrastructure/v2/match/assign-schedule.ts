import { scoringTransaction } from "../transaction";
import type { Knex } from "knex";
import {
  assertMatchCanBeScheduled,
  type ScheduleAssignmentPort,
} from "../../../application/v2/match/assign-schedule";
import { ApiError } from "../../../domain/v2/contracts";
import { databaseError } from "../../../shared/v2/errors";
import type { AuditWriter } from "../audit";

/** Update scheduling fields under a row lock and enforce a unique event/arena/date slot. */
export function createScheduleAssignmentPort(
  db: Knex,
  audit: AuditWriter,
): ScheduleAssignmentPort {
  return {
    /** Check the current match state, persist the assignment, and audit it atomically. */
    async assign(id, input, context) {
      try {
        return await scoringTransaction(db, async (trx) => {
          const scope = await trx("match_schedule").where({ id }).first("events_id");
          if (!scope) throw new ApiError(404, "NOT_FOUND", "Match schedule not found");
          const event = await trx("events").where({ id: scope.events_id }).forUpdate().first("arena");
          const match = await trx("match_schedule")
            .where({ id, events_id: scope.events_id })
            .forUpdate()
            .first();
          if (!match)
            throw new ApiError(404, "NOT_FOUND", "Match schedule not found");
          assertMatchCanBeScheduled(match.status);
          if (event?.arena != null && input.arena > event.arena) {
            throw new ApiError(
              400,
              "INVALID_ARENA",
              "Arena exceeds the event's arena count",
            );
          }
          const changes = {
            ...input,
            updated_by: context.actor_id,
            updated_at: Date.now(),
          };
          await trx("match_schedule").where({ id }).update(changes);
          await audit.success(
            trx,
            "match_schedule",
            id,
            "update",
            {
              action: "assign_schedule",
              before: match,
              after: { ...match, ...changes },
            },
            context,
          );
          return { id, ...input };
        });
      } catch (error) {
        const mapped = databaseError(error);
        await audit.failure(
          "match_schedule",
          id,
          "update",
          { action: "assign_schedule", attempted: input },
          context,
          mapped.code,
        );
        throw mapped;
      }
    },
  };
}
