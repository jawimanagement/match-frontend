import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { migrationConfig } from "../src/infrastructure/config/migrations";
import { CompiledMigrationSource } from "../src/infrastructure/database/migration-source";

test("migrations run compiled JavaScript but new migrations are created in the TypeScript source directory", () => {
    const compiled = path.resolve("server/dist");
    const config = migrationConfig(compiled);
    assert.equal(config.directory, path.join(compiled, "database/migrate"));
    assert.equal(config.extension, "js");
    assert.deepEqual(config.loadExtensions, [".js"]);
    assert.ok(config.migrationSource instanceof CompiledMigrationSource);
    assert.deepEqual(migrationConfig(compiled, true), { directory: path.resolve(compiled, "../src/database/migrate"), extension: "ts", loadExtensions: [".js"] });
});

test("compiled migration loading retains original TypeScript history names and order", async t => {
    const directory = await mkdtemp(path.join(os.tmpdir(), "scoring-migration-test-"));
    t.after(() => rm(directory, { recursive: true, force: true }));
    await writeFile(path.join(directory, "20250723075229_events.js"), "exports.up = async () => {}; exports.down = async () => {};");
    await writeFile(path.join(directory, "20250723074623_role.js"), "exports.up = async () => {}; exports.down = async () => {};");
    await writeFile(path.join(directory, "notes.txt"), "ignored");
    const source = new CompiledMigrationSource(directory);
    const files = await source.getMigrations();
    assert.deepEqual(files.map(file => source.getMigrationName(file)), ["20250723074623_role.ts", "20250723075229_events.ts"]);
    const migration = await source.getMigration(files[0]);
    assert.equal(typeof migration.up, "function");
    assert.equal(typeof migration.down, "function");
});
