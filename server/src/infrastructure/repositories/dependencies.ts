import type { Knex } from "knex";
import type { ENV } from "../config/env";
import type categories from "../config/categories";
export interface AuditLogger {
  save(
    table: string,
    value: object,
    id: string,
    operation: "update" | "delete" | "insert",
  ): Promise<void>;
}
export interface PersistenceDependencies {
  mainDB: Knex;
  dewanDB: Knex;
  logger: AuditLogger;
  config: typeof ENV;
  categories: typeof categories;
  newId: () => string;
}
