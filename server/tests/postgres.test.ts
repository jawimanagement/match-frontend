import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { postgresConnectionSettings, postgresConnectionUrl, postgresKnexConfig } from "../src/infrastructure/config/postgres";

const env = { DB_HOST: "db.example.invalid", DB_USER: "scoring", DB_PASS: "test-password", DB_NAME: "scoring_test" };

test("PostgreSQL configuration uses DB_* settings without legacy MySQL session hooks", () => {
    const settings = postgresConnectionSettings(env);
    assert.equal(settings.port, 5432);
    assert.equal(settings.schema, "public");
    const config = postgresKnexConfig({ ...env, DB_PORT: "5544", DB_SCHEMA: "scoring" });
    assert.equal(config.client, "pg");
    assert.deepEqual(config.searchPath, ["scoring"]);
    assert.equal((config.connection as { port: number }).port, 5544);
    assert.equal((config.pool as { afterCreate?: unknown }).afterCreate, undefined);
    assert.equal((config.pool as { min: number }).min, 0);
});

test("Prisma URLs round-trip credentials containing reserved characters", () => {
    const input = { ...env, DB_USER: "user@name", DB_PASS: "a#b@c/d:e%f?g&h", DB_NAME: "scoring test" };
    const url = new URL(postgresConnectionUrl(input));
    assert.equal(decodeURIComponent(url.username), input.DB_USER);
    assert.equal(decodeURIComponent(url.password), input.DB_PASS);
    assert.equal(decodeURIComponent(url.pathname.slice(1)), input.DB_NAME);
    assert.equal(url.searchParams.get("schema"), "public");
    assert.equal(url.searchParams.get("sslmode"), "disable");
    const ipv6 = new URL(postgresConnectionUrl({ ...env, DB_HOST: "::1", DB_SSL: "true" }));
    assert.equal(ipv6.hostname, "[::1]");
    assert.equal(ipv6.searchParams.get("sslmode"), "verify-full");
    assert.deepEqual((postgresKnexConfig({ ...env, DB_SSL: "verify-full" }).connection as { ssl: object }).ssl, { rejectUnauthorized: true });
});

test("invalid or missing PostgreSQL settings fail without disclosing credentials", () => {
    assert.throws(() => postgresConnectionSettings({ MAIN_DB_HOST: "legacy" }), /DB_HOST/);
    for (const DB_PORT of ["0", "65536", "5432extra", "5.5", "NaN"]) assert.throws(() => postgresConnectionSettings({ ...env, DB_PORT }), /DB_PORT/);
    assert.throws(() => postgresConnectionSettings({ ...env, DB_SCHEMA: "public; drop schema public" }), /DB_SCHEMA/);
    assert.throws(() => postgresConnectionSettings({ ...env, DB_SSL: "insecure" }), /DB_SSL/);
    try { postgresConnectionSettings({ ...env, DB_USER: undefined }); } catch (error) {
        assert.equal(String(error).includes(env.DB_PASS), false);
        assert.match(String(error), /DB_USER/);
    }
});

test("PostgreSQL migration is independent of legacy MySQL migrations and matches the package snapshot", () => {
    const root = path.resolve(__dirname, "../..");
    const schema = readFileSync(path.join(root, "src/database/postgres/schema.prisma"), "utf8");
    const canonical = readFileSync(require.resolve("@musthida/scoring-entities/prisma/schema.prisma"), "utf8");
    // Application-owned indexes may differ from the canonical snapshot.
    const withoutIndexes = (value: string) => value.split("\n").filter(line => !line.trim().startsWith("@@index")).join("\n");
    assert.equal(withoutIndexes(schema), withoutIndexes(canonical));
    const sql = readFileSync(path.join(root, "src/database/postgres/migrations/20261107000000_initial_entities/migration.sql"), "utf8");
    assert.equal([...sql.matchAll(/CREATE TABLE /g)].length, 21);
    assert.match(sql, /BEGIN;/);
    assert.match(sql, /COMMIT;/);
    assert.match(sql, /CREATE TABLE "public"\."match_schedule"|CREATE TABLE "match_schedule"/);
    assert.doesNotMatch(sql, /DROP TABLE|ENGINE=|SET SESSION wait_timeout/);
});
