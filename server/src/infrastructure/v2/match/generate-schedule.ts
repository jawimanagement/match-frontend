import { scoringTransaction } from "../transaction";
import { createHash } from "node:crypto";
import type { Knex } from "knex";
import type { GenerateSchedule } from "../../../application/v2/match/generate-schedule";
import { ApiError } from "../../../domain/v2/contracts";
import { planSchedule } from "../../../domain/v2/generate-schedule";
import { databaseError } from "../../../shared/v2/errors";
import type { AuditWriter } from "../audit";

/** Preview or commit the same plan under the event's scheduling lock. */
export function createScheduleGenerator(db: Knex, audit: AuditWriter): GenerateSchedule {
  return async (eventId, input, context, expected) => {
    try {
      return await scoringTransaction(db, async (trx) => {
        const event = await trx("events").where({ id: eventId }).forUpdate().first("arena");
        if (!event) throw new ApiError(404, "NOT_FOUND", "Event not found");
        if (!event.arena || event.arena < 1)
          throw new ApiError(400, "INVALID_ARENA", "Set the arena count for this event before generating schedules.");
        if (new Set(input.group_ids).size !== input.group_ids.length)
          throw new ApiError(400, "INVALID_BRACKET", "Select each pool only once.");
        const anchors = await trx("draw as d").join("match_schedule as m", "m.id", "d.match_schedule_id")
          .where({ "d.events_id": eventId, "d.draw_type": "match" }).whereNotNull("m.bracket_number")
          .whereIn("d.id", input.group_ids).select("d.id", "d.weight_id", "d.pool");
        const byId = new Map(anchors.map((anchor) => [anchor.id, anchor]));
        const scopeKey = (row: { weight_id: string; pool: number }) => `${row.weight_id}:${row.pool}`;
        const scopeIds = new Map(anchors.map((anchor) => [scopeKey(anchor), anchor.id]));
        if (anchors.length !== input.group_ids.length || scopeIds.size !== anchors.length)
          throw new ApiError(400, "INVALID_BRACKET", "Select distinct knockout pools from this event.");
        const rows = await trx("match_schedule")
          .where({ events_id: eventId, schedule_type: "match" }).whereNotNull("bracket_number")
          .whereIn(["weight_id", "pool"], anchors.map(({ weight_id, pool }) => [weight_id, pool]))
          .orderBy("id").forUpdate();
        // Older draws can still contain finished bye placeholders.
        const byes = new Map(rows.filter((row) => row.status === "finished" && row.winner &&
          (!row.blue_corner || !row.red_corner)).map((row) => [row.id, row]));
        const playable = rows.filter((row) => !byes.has(row.id));
        if (playable.some((row) => row.status !== "pending"))
          throw new ApiError(409, "MATCH_NOT_PENDING", "Only pools with pending playable matches can be generated.");
        const teamCounts = new Map<string, number>();
        if (input.mode === "random") {
          const placements: { weight_id: string; pool: number; team_count: number | string }[] = await trx("draw as d").join("match_schedule as m", "m.id", "d.match_schedule_id")
            .where({ "d.events_id": eventId, "d.draw_type": "match" }).whereNotNull("m.bracket_number")
            .whereIn(["d.weight_id", "d.pool"], anchors.map(({ weight_id, pool }) => [weight_id, pool]))
            .groupBy("d.weight_id", "d.pool").select("d.weight_id", "d.pool")
            .select(trx.raw("count(distinct d.participant_team_id) as team_count"));
          for (const row of placements) teamCounts.set(scopeKey(row), Number(row.team_count));
        }
        const groups = input.group_ids.map((id) => {
          const scope = scopeKey(byId.get(id)!);
          const matches = playable.filter((row) => scopeKey(row) === scope)
            .sort((a, b) => a.bracket_number - b.bracket_number)
            .map((row) => ({ ...row, group_id: id }));
          return { matches, teamCount: teamCounts.get(scope) ?? 0 };
        });
        if (groups.some(({ matches }) => !matches.length))
          throw new ApiError(409, "INVALID_BRACKET", "A selected pool has no playable matches.");
        const eventMatches = () => trx("match_schedule").where({ events_id: eventId }).whereNotNull("schedule_number");
        const latest = await eventMatches().max({ number: "schedule_number" }).first();
        const plan = planSchedule(input, event.arena, groups, input.numbering === "restart" ? 1 : Number(latest?.number ?? 0) + 1);
        if (plan.matches.some(({ schedule_number }) => schedule_number > 2147483647))
          throw new ApiError(409, "SCHEDULE_CONFLICT", "Schedule numbers exceed the supported range.");
        const selectedIds = playable.map(({ id }) => id);
        if (input.numbering === "restart") {
          const scopeById = new Map(playable.map(row => [row.id, row]));
          const assigned = new Set(plan.matches.map(({ id, schedule_number }) =>
            `${scopeKey(scopeById.get(id)!)}:${schedule_number}`));
          const outside = await eventMatches().where({ schedule_type: "match" })
            .whereIn(["weight_id", "pool"], anchors.map(({ weight_id, pool }) => [weight_id, pool]))
            .whereNotIn("id", selectedIds).select("weight_id", "pool", "schedule_number");
          const collision = outside.find(row => assigned.has(`${scopeKey(row)}:${row.schedule_number}`));
          if (collision) throw new ApiError(409, "SCHEDULE_CONFLICT",
            `Schedule #${collision.schedule_number} already exists in pool ${collision.pool} for this weight and schedule type.`);
        }
        const fingerprint = createHash("sha256").update(JSON.stringify(plan)).digest("hex");
        if (expected === undefined) return { ...plan, fingerprint };
        if (expected !== fingerprint)
          throw new ApiError(409, "SCHEDULE_CHANGED", "The schedule has changed. Generate a new preview before saving.");

        // Clear old numbers inside the transaction so reassignment can swap existing slots.
        await trx("match_schedule").whereIn("id", selectedIds).update({ schedule_number: null });
        const previous = new Map(playable.map((row) => [row.id, row]));
        const updatedAt = Date.now();
        const changes = plan.matches.map(({ id, arena, schedule_number }) => ({ id, arena, schedule_number }));
        for (let offset = 0; offset < changes.length; offset += 500) {
          const batch = changes.slice(offset, offset + 500);
          await trx.raw(`update match_schedule as m
            set arena = v.arena, schedule_number = v.number, updated_by = ?, updated_at = ?
            from (values ${batch.map(() => "(?::char(26), ?::integer, ?::integer)").join(", ")}) as v(id, arena, number)
            where m.id = v.id`, [context.actor_id, updatedAt, ...batch.flatMap(({ id, arena, schedule_number }) => [id, arena, schedule_number])]);
        }
        await db.batchInsert("logs", changes.map(({ id, ...assignment }) => {
          const before = previous.get(id);
          const record = audit.record("match_schedule", id, "update", "success", {
            action: "generate_schedule", before, after: { ...before, ...assignment, updated_by: context.actor_id, updated_at: updatedAt },
          }, context);
          return { ...record, data: JSON.stringify(record.data) };
        }), 500).transacting(trx);
        return { ...plan, fingerprint };
      });
    } catch (error) {
      const mapped = databaseError(error);
      if (expected !== undefined)
        await audit.failure("match_schedule", eventId, "update", { action: "generate_schedule", attempted: input }, context, mapped.code);
      throw mapped;
    }
  };
}
