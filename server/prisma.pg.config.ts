import { defineConfig } from "prisma/config";
import { loadEnvironment } from "./src/infrastructure/config/load-environment";
import { postgresConnectionUrl } from "./src/infrastructure/config/postgres";

loadEnvironment();
export default defineConfig({
    schema: "src/database/postgres/schema.prisma",
    migrations: { path: "src/database/postgres/migrations" },
    datasource: { url: postgresConnectionUrl(process.env) },
});
