import { scoringTransaction } from "../transaction";
import type { Knex } from "knex";
import type { StartMatch } from "../../../application/v2/match/start-match";
import { ApiError } from "../../../domain/v2/contracts";
import { databaseError } from "../../../shared/v2/errors";
import type { AuditWriter } from "../audit";

/** Switch the running match under the event lock and audit every status change. */
export function createStartMatch(db: Knex, audit: AuditWriter): StartMatch {
  return async (input, context) => {
    const { id, events_id, arena } = input;
    try {
      return await scoringTransaction(db, async trx => {
        const event = await trx("events").where({ id: events_id }).forUpdate().first("id");
        if (!event) throw new ApiError(404, "NOT_FOUND", "Event not found.");
        const scope = { events_id, arena };
        const matches = await trx("match_schedule").where(scope)
          .andWhere(query => query.where({ id }).orWhere({ status: "running" }))
          .orderBy("id").forUpdate();
        const target = matches.find(match => match.id === id);
        if (!target) throw new ApiError(409, "INVALID_MATCH_SCOPE", "The match is not assigned to this event and arena.");
        const finished = matches.filter(match => match.id !== id);
        const finished_ids = finished.map(match => match.id);
        const metadata = { updated_at: Date.now(), updated_by: context.actor_id };
        if (finished_ids.length)
          await trx("match_schedule").whereIn("id", finished_ids).update({ ...metadata, status: "finished" });
        if (target.status !== "running")
          await trx("match_schedule").where({ id }).update({ ...metadata, status: "running" });
        for (const before of [...finished, ...(target.status === "running" ? [] : [target])]) {
          const status = before.id === id ? "running" : "finished";
          await audit.success(trx, "match_schedule", before.id, "update", {
            action: "start_match", before, after: { ...before, ...metadata, status },
          }, context);
        }
        return { id, finished_ids };
      }, "execution");
    } catch (error) {
      const mapped = databaseError(error);
      await audit.failure("match_schedule", id, "update", { action: "start_match", attempted: input }, context, mapped.code);
      throw mapped;
    }
  };
}
