const postgresDB = require("../dist/infrastructure/database/knexPostgresDB").default;
(async () => {
    try {
        const result = await postgresDB.raw("select current_database() as database, current_user as username, version() as version");
        console.log(JSON.stringify(result.rows[0], null, 2));
    } catch (error) {
        console.error(`PostgreSQL connection failed${error.code ? ` (${error.code})` : ""}`);
        process.exitCode = 1;
    } finally {
        await postgresDB.destroy();
    }
})();
