import { randomUUID } from "crypto";
import jawiDB from "./knexMainDB";

const save = async (table_target: string, value: { [s: string]: any }, primary_key: string, query: "update" | "delete" | "insert") => {
    const table = "log_table";
    const id = randomUUID();
    try {
        await jawiDB.transaction(async (trx) => {
            const existing = await trx(table).where({ table_target, primary_key }).first();
            const status = query === "delete" ? 2 : 1;
            if (existing) {
                // Update existing log entry
                await trx(table).where({ table_target, primary_key }).update({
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
}

const logger = {
    save,
}
export default logger;