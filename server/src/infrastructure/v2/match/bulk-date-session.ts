import { scoringTransaction } from "../transaction";
import type { Knex } from "knex";
import type { AssignBulkDateSession } from "../../../application/v2/match/bulk-date-session";
import { ApiError } from "../../../domain/v2/contracts";
import { databaseError } from "../../../shared/v2/errors";
import type { AuditWriter } from "../audit";

/** Assign one date and session to the selected pending matches, with atomic audit records. */
export function createBulkDateSessionAssignment(db: Knex, audit: AuditWriter): AssignBulkDateSession {
  return async (eventId, input, context) => {
    const { ids, date, session } = input;
    try {
      return await scoringTransaction(db, async (trx) => {
        const event = await trx("events").where({ id: eventId }).forUpdate().first("id");
        if (!event) throw new ApiError(404, "NOT_FOUND", "Event not found.");
        if (new Set(ids).size !== ids.length)
          throw new ApiError(400, "INVALID_DATA", "Select each match only once.");
        const matches = trx("match_schedule").where({ events_id: eventId }).whereIn("id", ids);
        const before = await matches.clone().orderBy("id").forUpdate().select("*");
        if (before.length !== ids.length)
          throw new ApiError(404, "NOT_FOUND", "One or more selected matches do not belong to this event.");
        if (before.some(({ status }) => status !== "pending"))
          throw new ApiError(409, "MATCH_NOT_PENDING", "Only pending matches can be assigned.");
        const changes = { date, session, updated_at: Date.now(), updated_by: context.actor_id };
        const updated = await matches.update(changes);
        await trx("logs").insert(before.map((row) => {
          const record = audit.record("match_schedule", row.id, "update", "success", {
            action: "bulk_date_session_assignment", before: row, after: { ...row, ...changes },
          }, context);
          return { ...record, data: JSON.stringify(record.data) };
        }));
        return { updated };
      });
    } catch (error) {
      const mapped = databaseError(error);
      await audit.failure("match_schedule", eventId, "update", {
        action: "bulk_date_session_assignment", attempted: input,
      }, context, mapped.code);
      throw mapped;
    }
  };
}
