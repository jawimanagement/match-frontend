import knex from "knex";
import { loadEnvironment } from "../config/load-environment";
import { postgresKnexConfig } from "../config/postgres";

loadEnvironment();
// Separate from the legacy MySQL repositories. Connects on the first query.
const postgresDB = knex(postgresKnexConfig(process.env));

// log query and bindings to console for debugging
// Print SQL and bindings for troubleshooting; raw bindings can contain sensitive data.
postgresDB.on("query", (queryData: { sql: string; bindings: unknown[] }) => {
  const date = new Date();
  const timestamp = `${date.toDateString()} ${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}:${date.getSeconds().toString().padStart(2, "0")}`;

  const colors = {
    yellow: "\x1b[33m",
    reset: "\x1b[0m",
    red: "\x1b[31m",
  };

  console.log(
    `${colors.yellow}[${timestamp}] :: [${process.env.DB_SCHEMA ?? "public"}.${process.env.DB_NAME}]`,
  );

  console.log(`${colors.red}[SQL]${colors.reset}`, queryData.sql);

  if (queryData.bindings) {
    console.log(`${colors.red}[Bindings]${colors.reset}`, queryData.bindings);
  }
});
export default postgresDB;
