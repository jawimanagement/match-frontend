import { scoringTransaction } from "../transaction";
import type { Knex } from "knex";
import type { BulkAssignSchedule } from "../../../application/v2/match/bulk-assignment";
import { ApiError } from "../../../domain/v2/contracts";
import { databaseError } from "../../../shared/v2/errors";
import type { AuditWriter } from "../audit";

interface Bout {
  id: string;
  status: string;
  schedule_number: number | null;
  next_match_schedule_id: string | null;
}

/** Save the event's selected assignments and their audit records atomically. */
export function createBulkScheduleAssignment(db: Knex, audit: AuditWriter): BulkAssignSchedule {
  return async (eventId, input, context) => {
    try {
      return await scoringTransaction(db, async (trx) => {
        const event = await trx("events").where({ id: eventId }).forUpdate().first("arena");
        if (!event) throw new ApiError(404, "NOT_FOUND", "Event not found");
        if (!event.arena || input.matches.some(({ arena }) => arena > event.arena))
          throw new ApiError(400, "INVALID_ARENA", "Select an arena configured for this event.");
        const numbers = new Map(input.matches.map(({ id, schedule_number }) => [id, schedule_number]));
        const ids = [...numbers.keys()];
        if (ids.length !== input.matches.length)
          throw new ApiError(400, "INVALID_DATA", "Select each match only once.");
        const selected = await trx("match_schedule").where({ events_id: eventId }).whereIn("id", ids)
          .orderBy("id").forUpdate();
        if (selected.length !== ids.length)
          throw new ApiError(404, "NOT_FOUND", "One or more selected matches do not belong to this event.");
        if (selected.some(({ status }) => status !== "pending"))
          throw new ApiError(409, "MATCH_NOT_PENDING", "Only pending matches can be edited.");
        const previous = new Map(selected.map(row => [row.id, row]));
        const scopes = selected.map(row => [row.weight_id, row.pool, row.schedule_type]);
        const occupied = await trx("match_schedule").where({ events_id: eventId })
          .whereIn(["weight_id", "pool", "schedule_type"], scopes).whereNotIn("id", ids)
          .whereIn("schedule_number", [...numbers.values()])
          .select("weight_id", "pool", "schedule_type", "schedule_number");
        /** Identify a schedule number within this event's uniqueness scope. */
        const key = (row: { weight_id: string; pool: number; schedule_type: string }, number: number) =>
          `${row.weight_id}:${row.pool}:${row.schedule_type}:${number}`;
        const used = new Set(occupied.map(row => key(row, row.schedule_number)));
        for (const { id, schedule_number } of input.matches) {
          const row = previous.get(id)!;
          const scope = key(row, schedule_number);
          if (used.has(scope))
            throw new ApiError(409, "SCHEDULE_CONFLICT", `Schedule #${schedule_number} already exists in pool ${row.pool} for this weight and schedule type.`);
          used.add(scope);
        }

        const destinations = selected.flatMap(({ next_match_schedule_id }) => next_match_schedule_id ? [next_match_schedule_id] : []);
        const related: Bout[] = await trx("match_schedule").where({ events_id: eventId })
          .where(builder => builder.whereIn("id", destinations).orWhereIn("next_match_schedule_id", ids))
          .select("id", "status", "schedule_number", "next_match_schedule_id");
        const bouts = new Map<string, Bout>([...related, ...selected].map(bout => [bout.id, bout]));
        for (const bout of bouts.values()) {
          const target = bout.next_match_schedule_id && bouts.get(bout.next_match_schedule_id);
          if (!target || !(numbers.has(bout.id) || numbers.has(target.id))) continue;
          const feeder = numbers.get(bout.id) ?? bout.schedule_number;
          const next = numbers.get(target.id) ?? target.schedule_number;
          if (feeder != null && next != null && feeder >= next)
            throw new ApiError(409, "INVALID_SCHEDULE_ORDER", `Feeder schedule #${feeder} must come before its next bout (#${next}).`);
        }

        // Clear selected numbers before applying the final values so swaps are atomic.
        await trx("match_schedule").whereIn("id", ids).update({ schedule_number: null });
        const updatedAt = Date.now();
        await trx.raw(`update match_schedule as m
          set arena = v.arena, schedule_number = v.number, updated_by = ?, updated_at = ?
          from (values ${input.matches.map(() => "(?::char(26), ?::integer, ?::integer)").join(", ")}) as v(id, arena, number)
          where m.id = v.id`, [context.actor_id, updatedAt,
          ...input.matches.flatMap(({ id, arena, schedule_number }) => [id, arena, schedule_number])]);
        const records = input.matches.map(({ id, ...changes }) => {
          const before = previous.get(id);
          const record = audit.record("match_schedule", id, "update", "success", {
            action: "bulk_schedule_assignment", before,
            after: { ...before, ...changes, updated_at: updatedAt, updated_by: context.actor_id },
          }, context);
          return { ...record, data: JSON.stringify(record.data) };
        });
        await trx("logs").insert(records);
        return input;
      });
    } catch (error) {
      const mapped = databaseError(error);
      await audit.failure("match_schedule", eventId, "update", {
        action: "bulk_schedule_assignment", attempted: input,
      }, context, mapped.code);
      throw mapped;
    }
  };
}
