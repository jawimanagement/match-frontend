import { randomUUID } from "crypto";
import type { Knex } from "knex";
import type { AuditLogger } from "../repositories/dependencies";
export default function createAuditLogger(mainDB: Knex): AuditLogger {
  const save = async (
    table_target: string,
    value: object,
    primary_key: string,
    query: "update" | "delete" | "insert",
  ) => {
    const table = "log_table";
    const id = randomUUID();
    try {
      await mainDB.transaction(async (trx) => {
        const existing = await trx(table)
          .where({ table_target, primary_key })
          .first();
        const status = query === "delete" ? 2 : 1;
        if (existing) {
          // Update existing log entry
          await trx(table)
            .where({ table_target, primary_key })
            .update({
              value: JSON.stringify(value),
              updated_at: new Date(),
            });
        } else {
          // Insert new log entry
          await trx(table).insert({
            id,
            table_target,
            primary_key,
            value: JSON.stringify(value),
            status,
            updated_at: new Date(),
          });
        }
      });
    } catch (error: any) {
      throw new Error(error?.message || error);
    }
  };
  const logger = {
    save,
  };
  return logger;
}
