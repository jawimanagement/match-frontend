import knex from "knex";
import { loadEnvironment } from "../config/load-environment";
import { postgresKnexConfig } from "../config/postgres";

loadEnvironment();
// Separate from the legacy MySQL repositories. Connects on the first query.
const postgresDB = knex(postgresKnexConfig(process.env));

if (process.env.DB_DEBUG_SQL === "true") {
  postgresDB.on("query", ({ sql }: { sql: string }) => {
    console.debug("[PostgreSQL]", sql);
  });
}

export default postgresDB;
