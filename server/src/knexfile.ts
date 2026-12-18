import dbConfig from "./infrastructure/config/database";
import { migrationConfig } from "./infrastructure/config/migrations";
export default {
    development: {
        ...dbConfig.main,
        migrations: migrationConfig(__dirname, process.env.MIGRATION_SOURCE === "1"),
    },
};
