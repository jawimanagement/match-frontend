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
import { createFinishMatch } from "../src/infrastructure/v2/match/finish-match";

const live = process.env.V2_TEST_DATABASE === "1" && process.env.V2_TEST_PEER_METADATA === "1" ? test : test.skip;

/** Exercise the actual Finish repository with peer guards and another arena's protected execution state. */
live("v2 peer finish projects another arena atomically and rolls back on projection audit failure", async t => {
  loadEnvironment();
  const schema = "v2_peer_" + randomUUID().replaceAll("-", "");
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
  for (const entry of readdirSync(migrations, { withFileTypes: true }).filter(item => item.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    await runFixtureSQL(readFileSync(path.join(migrations, entry.name, "migration.sql"), "utf8").replaceAll('"public"', `"${schema}"`));
  }
  const role = ulid(), actor = ulid(), event = ulid(), category = ulid(), age = ulid(), weight = ulid(), contingent = ulid();
  const a = ulid(), b = ulid(), first = ulid(), final = ulid(), node = ulid(), other = ulid();
  await db("roles").insert({ id: role, name: "Operator", level: 1 });
  await db("users").insert({ id: actor, name: "Operator", username: actor, password: "not-a-login-fixture", roles_id: role });
  await db("events").insert({ id: event, external_id: event, name: "Peer test", arena: 2 });
  await db("category").insert({ id: category, external_id: category, name: "Fight", min_athlete: 1, max_athlete: 1, code: "tanding" });
  await db("age_group").insert({ id: age, external_id: age, name: "Adult" });
  await db("weight").insert({ id: weight, external_id: weight, category_id: category, age_group_id: age });
  await db("contingent").insert({ id: contingent, external_id: contingent, events_id: event, name: "Test" });
  await db("participant_team").insert([a, b].map(id => ({ id, weight_id: weight, contingent_id: contingent, events_id: event })));
  const common = { events_id: event, weight_id: weight, pool: 1, round: 1, created_at: 0, updated_at: 0, created_by: actor, updated_by: actor };
  await db("match_schedule").insert({ ...common, id: final, arena: 2, qualification: "final", schedule_number: 2, bracket_number: 2 });
  await db("match_schedule").insert({ ...common, id: first, arena: 1, qualification: "semifinal", schedule_number: 1, bracket_number: 1, blue_corner: a, red_corner: b, next_match_schedule_id: final, next_corner: "red" });
  const peerSQL = process.env.V2_PEER_MIGRATIONS_DIR ?? path.resolve(root, "../../log-services/internal/infrastructure/postgres/peer_scoring");
  for (const file of ["0001_receipts.sql", "0002_local_capture.sql", "0003_incoming_application.sql", "0004_snapshot_baselines.sql", "0005_authority_registry.sql"]) await runFixtureSQL(readFileSync(path.join(peerSQL, file), "utf8"));
  // The Go installer verifies full history separately; this disposable harness needs the version probe only.
  await db.raw("CREATE TABLE log_service_peer_schema(version integer PRIMARY KEY); INSERT INTO log_service_peer_schema VALUES(5)");
  await db("log_service_peer_local_control").insert({ singleton: true, node_id: node, enabled: true });
  for (const [id, arena] of [[first, 1], [final, 2]] as const) {
    await db("log_service_peer_bindings").insert({ entity_kind: "match_schedule", entity_id: id, event_id: event, arena });
    for (const scope of ["planning", "execution"]) {
      const owner = id === first && scope === "execution" ? node : other;
      await db("log_service_peer_ownership").insert({ event_id: event, entity_kind: "match_schedule", entity_id: id, ownership_scope: scope, arena, owner_node_id: owner, authority_epoch: 1, record_version: id === final ? 5 : 0 });
      await db("log_service_peer_local_grants").insert({ entity_kind: "match_schedule", entity_id: id, ownership_scope: scope, owner_node_id: owner, authority_epoch: 1 });
    }
  }
  const finish = createFinishMatch(db, new AuditWriter(db));
  const context = { actor_id: actor, request_id: randomUUID() };
  await finish({ match_schedule_id: first, winner: a, remarks: "score" }, context);
  assert.equal((await db("match_schedule").where({ id: final }).first()).red_corner, a);
  assert.equal((await db("log_service_peer_ownership").where({ entity_id: final, ownership_scope: "execution" }).first()).record_version, "5");
  const facts = await db("log_service_peer_local_facts");
  assert.equal(facts.length, 1);
  assert.equal(facts[0].entity_id, first);
  await db.raw(`CREATE FUNCTION fixture_reject_projection() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF NEW.data->>'action' LIKE 'peer_corner:%' THEN RAISE EXCEPTION 'projection audit unavailable'; END IF; RETURN NEW; END $$;
    CREATE TRIGGER fixture_reject_projection BEFORE INSERT ON logs FOR EACH ROW EXECUTE FUNCTION fixture_reject_projection()`);
  await assert.rejects(finish({ match_schedule_id: first, winner: b, remarks: "technique" }, context));
  assert.equal((await db("match_schedule").where({ id: first }).first()).winner, a);
  assert.equal((await db("match_schedule").where({ id: final }).first()).red_corner, a);
  assert.equal((await db("log_service_peer_local_groups")).length, 1);
});
