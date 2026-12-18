import { scoringTransaction } from "../transaction";
import type { Knex } from "knex";
import { ulid } from "ulid";
import type {
  DrawGroupInput,
  DrawGroupRepository,
  DrawGroupTransaction,
} from "../../../application/v2/draw/save-draw-group";
import {
  ApiError,
  type AuditContext,
} from "../../../domain/v2/contracts";
import { databaseError } from "../../../shared/v2/errors";
import type { AuditWriter } from "../audit";
import { drawTeamQuery } from "./team-eligibility";

/** Lock the teams and members before checking scope and eligibility. */
async function assertDrawTeams(
  trx: Knex.Transaction,
  input: DrawGroupInput,
): Promise<void> {
  const ids = [
    ...new Set(
      input.result.flatMap(({ teams }) =>
        teams.map((team) => team.participant_team_id),
      ),
    ),
  ];
  const rows = await trx("participant_team")
    .where({ events_id: input.event_id, weight_id: input.weight_id })
    .whereIn("id", ids)
    .orderBy("id")
    .forUpdate()
    .select("id");
  if (rows.length !== ids.length) {
    throw new ApiError(
      409,
      "TEAM_MISMATCH",
      "Every team must belong to this event and weight",
    );
  }
  await trx("participant").whereIn("participant_team_id", ids)
    .orderBy("id").forShare().select("id");
  const valid = await drawTeamQuery(trx).whereIn("t.id", ids)
    .where("eligibility.valid", true).select("t.id");
  if (valid.length !== ids.length) {
    throw new ApiError(409, "TEAM_INELIGIBLE", "Every selected team must have valid members and meet its category size limits");
  }
}

/** Bind pool allocation and bracket writes to the locked event transaction. */
function createRepository(
  trx: Knex.Transaction,
  input: DrawGroupInput,
  context: AuditContext,
  audit: AuditWriter,
): DrawGroupRepository {
  /** Scope persisted placements to this event and weight. */
  const groupDraws = () => trx("draw").where({
    events_id: input.event_id, weight_id: input.weight_id,
  });

  return {
    /** Return a pool that already contains one of the requested teams. */
    async findExistingPool(ids) {
      const row = await trx("draw").whereIn("draw.participant_team_id", ids)
        .orderBy("draw.pool")
        .first("draw.pool");
      return row?.pool;
    },
    /** Include surviving bracket rows if their original draw placements were removed. */
    async findLastPool() {
      const draws = await groupDraws().max({ pool: "draw.pool" }).first();
      const matches = await trx("match_schedule")
        .where({ events_id: input.event_id, weight_id: input.weight_id })
        .whereNotNull("bracket_number")
        .max({ pool: "pool" })
        .first();
      return Math.max(Number(draws?.pool ?? 0), Number(matches?.pool ?? 0));
    },
    /** Persist bracket links, the original placements, and their success audit records in batches. */
    async saveBracket(pool, { matches, byeAdvancements }) {
      const now = Date.now();
      const matchIds = new Map(
        matches.map((match) => [match.bracket_number, ulid()]),
      );
      const rows = matches.map((match) => ({
        id: matchIds.get(match.bracket_number)!,
        events_id: input.event_id,
        weight_id: input.weight_id,
        schedule_type: "match",
        pool,
        bracket_number: match.bracket_number,
        qualification: match.qualification,
        red_corner: match.corners.red,
        blue_corner: match.corners.blue,
        next_match_schedule_id:
          match.next_bracket_number === null
            ? null
            : matchIds.get(match.next_bracket_number)!,
        next_corner: match.next_corner,
        winner: null,
        status: "pending",
        date: null,
        session: null,
        arena: null,
        schedule_number: null,
        created_at: now,
        updated_at: now,
        created_by: context.actor_id,
        updated_by: context.actor_id,
      }));
      const placements = matches.flatMap((match) =>
        match.teams.map((team) => ({
          ...team,
          id: ulid(),
          pool,
          draw_type: "match",
          match_schedule_id: matchIds.get(match.bracket_number)!,
          events_id: input.event_id,
          weight_id: input.weight_id,
          created_at: now,
          created_by: context.actor_id,
        })),
      );
      const savedMatches = await trx("match_schedule")
        .insert(rows)
        .returning("*");
      const savedPlacements = await trx("draw").insert(placements).returning("*");
      await audit.successMany(
        trx,
        [
          ...savedMatches.map((row) => ({
            table: "match_schedule",
            id: row.id,
            data: { action: "save_draw_group", after: row },
          })),
          ...savedPlacements.map((row) => ({
            table: "draw",
            id: row.id,
            data: {
              action: "save_draw_group", after: row,
              bye_advancements: byeAdvancements.filter(({ participant_team_id }) => participant_team_id === row.participant_team_id),
            },
          })),
        ],
        context,
      );
      return {
        id: placements.map(({ id }) => id).sort()[0],
        pool,
        matches: rows.map((row) => ({
          bracket_number: row.bracket_number,
          match_schedule_id: row.id,
        })),
        bye_advancements: byeAdvancements,
      };
    },
  };
}

/** Serialize draw submissions for an event and audit failure after rollback. */
export function createDrawGroupTransaction(
  db: Knex,
  audit: AuditWriter,
): DrawGroupTransaction {
  return {
    /** Keep team ownership checks and pool allocation in the same transaction as the inserts. */
    async run(input, context, work) {
      try {
        return await scoringTransaction(db, async (trx) => {
          const event = await trx("events")
            .where({ id: input.event_id })
            .forUpdate()
            .first("id");
          if (!event) throw new ApiError(404, "NOT_FOUND", "Event not found");
          const weight = await trx("weight")
            .where({ id: input.weight_id })
            .forShare().first("id", "category_id");
          if (!weight) throw new ApiError(404, "NOT_FOUND", "Weight not found");
          await trx("category").where({ id: weight.category_id }).forShare().first("id");
          await assertDrawTeams(trx, input);
          return work(createRepository(trx, input, context, audit));
        });
      } catch (error) {
        const mapped = databaseError(error);
        await audit.failure(
          "draw",
          input.weight_id,
          "create",
          { action: "save_draw_group", attempted: input },
          context,
          mapped.code,
        );
        throw mapped;
      }
    },
  };
}
