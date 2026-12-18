import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import knex from "knex";
import { ulid } from "ulid";
import { loadEnvironment } from "../src/infrastructure/config/load-environment";
import { postgresKnexConfig } from "../src/infrastructure/config/postgres";
import { AuditWriter } from "../src/infrastructure/v2/audit";
import { createEntityRepository } from "../src/infrastructure/v2/repository";
import { resources } from "../src/shared/v2/resources";
import type { Principal, SessionCache } from "../src/domain/v2/contracts";

const live = process.env.V2_TEST_DATABASE === "1" && process.env.V2_TEST_PEER_METADATA === "1" ? test : test.skip;
const catalog = "00000000000000000000000000";

/** Create catalog, event and event-scoped records through the real audited repository with peer guards enabled. */
live("v2 entity creation provisions ownership from the authority registry on the real schema", async t => {
  loadEnvironment();
  const schema = "v2_prov_" + randomUUID().replaceAll("-", "");
  const base = knex(postgresKnexConfig(process.env));
  await base.raw("CREATE SCHEMA ??", [schema]);
  const db = knex(postgresKnexConfig({ ...process.env, DB_SCHEMA: schema }));
  t.after(async () => { await db.destroy(); await base.raw("DROP SCHEMA ?? CASCADE", [schema]); await base.destroy(); });
  /** Execute trusted SQL fixtures through pg so JSONB ? operators are not rewritten as Knex bindings. */
  async function runFixtureSQL(sql: string): Promise<void> {
    const connection = await db.client.acquireConnection();
    try { await connection.query(sql); } finally { await db.client.releaseConnection(connection); }
  }
  const root = path.resolve(__dirname, "../..");
  const migrations = path.join(root, "src/database/postgres/migrations");
  for (const entry of readdirSync(migrations, { withFileTypes: true }).filter(item => item.isDirectory()).sort((a, b) => a.name.localeCompare(b.name)))
    await runFixtureSQL(readFileSync(path.join(migrations, entry.name, "migration.sql"), "utf8").replaceAll('"public"', `"${schema}"`));
  const peerSQL = process.env.V2_PEER_MIGRATIONS_DIR ?? path.resolve(root, "../../log-services/internal/infrastructure/postgres/peer_scoring");
  for (const file of ["0001_receipts.sql", "0002_local_capture.sql", "0003_incoming_application.sql", "0004_snapshot_baselines.sql", "0005_authority_registry.sql"])
    await runFixtureSQL(readFileSync(path.join(peerSQL, file), "utf8"));

  // Every real business column must have an ownership scope, otherwise guarded writes fail closed.
  const uncovered = await db.raw(`SELECT c.table_name, c.column_name FROM information_schema.columns c
    WHERE c.table_schema=? AND c.column_name<>'id' AND c.table_name IN (SELECT DISTINCT entity_kind FROM log_service_peer_field_policy)
    AND NOT EXISTS(SELECT 1 FROM log_service_peer_field_policy p WHERE p.entity_kind=c.table_name AND p.field_name=c.column_name)`, [schema]);
  assert.deepEqual(uncovered.rows, []);

  const role = ulid(), actor = ulid(), node = ulid();
  await db("roles").insert({ id: role, name: "Operator", level: 1 });
  await db("users").insert({ id: actor, name: "Operator", username: actor, password: "not-a-login-fixture", roles_id: role });
  await db("log_service_peer_local_control").insert({ singleton: true, node_id: node, enabled: true });
  const principal = { user_info: { id: actor, roles_id: role, roles_info: { id: role, level: 1 } }, session_id: ulid() } as unknown as Principal;
  const cache = { removeUser() {} } as unknown as SessionCache;
  const context = { actor_id: actor, request_id: randomUUID() };
  /** Bind the production repository for one registered resource table. */
  const repository = (table: string) => createEntityRepository(db, resources.find(item => item.table === table)!, principal, context, new AuditWriter(db), cache);

  await assert.rejects(repository("athletes").save({ id: ulid(), national_id: "1", name: "Before registry", gender: 1 }));
  await db("log_service_peer_authorities").insert({ scope_id: catalog, ownership_scope: "planning", arena: 0, owner_node_id: node, authority_epoch: 1, origin: "configured", assigned_by: actor });

  const athlete = ulid(), category = ulid(), event = ulid(), contingent = ulid();
  await repository("athletes").save({ id: athlete, national_id: "2", name: "Athlete", gender: 1 });
  await repository("category").save({ id: category, external_id: category, name: "Fight", min_athlete: 1, max_athlete: 1, code: "tanding" });
  await repository("events").save({ id: event, external_id: event, name: "Open", arena: 2 });
  await repository("contingent").save({ id: contingent, external_id: contingent, events_id: event, name: "Team" });

  const bindings = await db("log_service_peer_bindings").orderBy("entity_kind").select("entity_kind", "event_id", "arena");
  assert.deepEqual(bindings.map(row => [row.entity_kind, row.event_id === catalog ? "catalog" : row.event_id === event ? "event" : "other"]),
    [["athletes", "catalog"], ["category", "catalog"], ["contingent", "event"], ["events", "event"]]);

  // Unassigned draw schedules (arena NULL) are created and later assigned while guards are enabled.
  const age = ulid(), weight = ulid(), match = ulid();
  await repository("age_group").save({ id: age, external_id: age, name: "Adult" });
  await repository("weight").save({ id: weight, external_id: weight, category_id: category, age_group_id: age });
  await db.transaction(async trx => {
    await trx.raw("SELECT pg_advisory_xact_lock(684261935)");
    await trx("match_schedule").insert({ id: match, events_id: event, weight_id: weight, pool: 1, round: 1, qualification: "final", arena: null, created_at: 0, updated_at: 0, created_by: actor, updated_by: actor });
    await new AuditWriter(db).success(trx, "match_schedule", match, "create", { before: null, after: { id: match } }, context);
  });
  assert.equal(Number((await db("log_service_peer_bindings").where({ entity_id: match }).first()).arena), 0);
  await repository("match_schedule").update({ id: match, arena: 2 });
  const owners = await db("log_service_peer_ownership").where({ entity_id: match }).orderBy("ownership_scope").select("ownership_scope", "arena");
  assert.deepEqual(owners.map(row => [row.ownership_scope, Number(row.arena)]), [["execution", 2], ["planning", 2]]);
  const derived = await db("log_service_peer_authorities").where({ scope_id: event }).first();
  assert.equal(derived.origin, "derived");
  assert.equal(derived.owner_node_id, node);
  const grants = await db("log_service_peer_local_grants").count({ total: "*" }).first();
  assert.equal(Number(grants?.total), 8);
  const groups = await db("log_service_peer_local_groups").orderBy("event_id").select("event_id");
  assert.equal(groups.filter(row => row.event_id === catalog).length, 4);
  assert.equal(groups.filter(row => row.event_id === event).length, 4);
});
