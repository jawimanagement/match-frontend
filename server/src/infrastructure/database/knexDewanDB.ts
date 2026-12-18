import knex from "knex";
import { ENV } from "../config/env";
import dayjs from "dayjs";
const dewanDB = knex({
  client: "mysql2", // or 'pg' for PostgreSQL
  connection: {
    host: ENV.DEWAN_DB.HOST,
    user: ENV.DEWAN_DB.USER,
    password: ENV.DEWAN_DB.PASS,
    database: ENV.DEWAN_DB.NAME,
  },
  migrations: {
    extension: "ts",
    directory: "./src/database/migrate",
  },
});
dewanDB.on("query", (queryData) => {
  console.log(
    `[${ENV.DEWAN_DB.NAME}] ${dayjs(Date.now()).format("YYYY MMM DD H:m:s")} [SQL]`,
    queryData.sql,
  );
  if (queryData.bindings) {
    console.log(
      `[${ENV.DEWAN_DB.NAME}] ${dayjs(Date.now()).format("YYYY MMM DD H:m:s")} [Bindings]`,
      queryData.bindings,
    );
  }
});
export default dewanDB;
