import { ENV } from "../env";

const main = {
    client: 'mysql2', // or 'pg' for PostgreSQL
    connection: {
        host: ENV.MAIN_DB.HOST,
        user: ENV.MAIN_DB.USER,
        password: ENV.MAIN_DB.PASS,
        database: ENV.MAIN_DB.NAME,
    },
    migrations: {
        extension: "ts",
        directory: "database/migrate"
    },
    pool: {
        min: 0, // No always-open idle connections
        max: 10, // Cap active connections
        idleTimeoutMillis: 60000, // Knex closes idle connections after 1 min
        afterCreate: (conn: any, done: (err: Error | null, conn: any) => void) => {
            // Make MySQL close idle conns after 60 seconds
            conn.query("SET SESSION wait_timeout = 60;", (err: Error | null) => {
                done(err, conn);
            });
        },
    },
};

const dbConfig = {
    main,
};

export default dbConfig;