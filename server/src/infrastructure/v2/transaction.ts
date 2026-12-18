import { ApiError } from "../../domain/v2/contracts";
import type { Knex } from "knex";

/** Acquire the source ordering lock before row/event locks so bootstrap and audited writes serialize. */
export function scoringTransaction<T>(db: Knex, execute: (trx: Knex.Transaction) => Promise<T>, intent: "planning" | "execution" = "planning"): Promise<T> {
  return db.transaction(async trx => {
    await trx.raw("SET LOCAL lock_timeout='5s'");
    try { await trx.raw("SELECT pg_advisory_xact_lock(?)", [684261935]); }
    catch (error) {
      if ((error as { code?: string }).code === "55P03") throw new ApiError(503, "SCORING_WRITE_BUSY", "Scoring writes are temporarily busy. Please retry shortly.");
      throw error;
    }
    await trx.raw("SET LOCAL lock_timeout=DEFAULT");
    // Intent selects shared corner/metadata fields; database ownership grants still authorize the write.
    await trx.raw("SELECT set_config('log_service.peer_intent', ?, true)", [intent]);
    return execute(trx);
  });
}
