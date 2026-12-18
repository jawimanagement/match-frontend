import knex from "knex";
import { ENV } from "../config/env";
import dayjs from "dayjs";
import dbConfig from "../config/database";
const mainDB = knex(dbConfig.main);
mainDB.on("query", (queryData) => {
  console.log(
    `[${ENV.MAIN_DB.NAME}] ${dayjs(Date.now()).format("YYYY MMM DD H:m:s")} [SQL]`,
    queryData.sql,
  );
  if (queryData.bindings) {
    console.log(
      `[${ENV.MAIN_DB.NAME}] ${dayjs(Date.now()).format("YYYY MMM DD H:m:s")} [Bindings]`,
      queryData.bindings,
    );
  }
});
export default mainDB;
