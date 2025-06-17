import knex from 'knex';
import { ENV } from '../config/env';

const dewanDB = knex({
  client: 'mysql2', // or 'pg' for PostgreSQL
  connection: {
    host: ENV.DEWAN_DB.HOST,
    user: ENV.DEWAN_DB.USER,
    password: ENV.DEWAN_DB.PASS,
    database: ENV.DEWAN_DB.NAME,
  },
  migrations: {
    extension: "ts",
    directory: "./src/database/migrate"
  }
});

export default dewanDB;
