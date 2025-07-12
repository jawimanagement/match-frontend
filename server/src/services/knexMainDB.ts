import knex from 'knex';
import { ENV } from '../config/env';
import dayjs from 'dayjs';

const mainDB = knex({
  client: 'mysql2', // or 'pg' for PostgreSQL
  connection: {
    host: ENV.JAWI_DB.HOST,
    user: ENV.JAWI_DB.USER,
    password: ENV.JAWI_DB.PASS,
    database: ENV.JAWI_DB.NAME,
  },
  migrations: {
    extension: "ts",
    directory: "./src/database/migrate"
  }
});

mainDB.on('query', (queryData) => {
  console.log(`[${ENV.JAWI_DB.NAME}] ${dayjs(Date.now()).format("YYYY MMM DD H:m:s")} [SQL]`, queryData.sql);
  if (queryData.bindings) {
    console.log(`[${ENV.JAWI_DB.NAME}] ${dayjs(Date.now()).format("YYYY MMM DD H:m:s")} [Bindings]`, queryData.bindings);
  }
});

export default mainDB;
