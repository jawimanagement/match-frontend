import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { test } from "node:test";

const requireScript = createRequire(__filename);
const { findViolations } = requireScript(path.resolve(__dirname, "../../scripts/check-service-objects.cjs")) as { findViolations(sql: string): string[] };

/** Generated business migrations must not drop, alter or redefine Log Service peer metadata. */
test("migration guard rejects changes to peer metadata and accepts business DDL", () => {
  assert.deepEqual(findViolations(`CREATE TABLE "winner"(id char(26)); ALTER TABLE "match_schedule" ADD COLUMN note text;`), []);
  assert.equal(findViolations(`DROP TABLE "log_service_peer_bindings";`).length, 1);
  assert.equal(findViolations(`ALTER TABLE match_schedule DISABLE TRIGGER log_service_peer_capture;`).length, 1);
  assert.equal(findViolations(`CREATE OR REPLACE FUNCTION log_service_peer_provision() RETURNS void AS $$ BEGIN END $$ LANGUAGE plpgsql;`).length, 1);
  assert.equal(findViolations(`TRUNCATE log_service_peer_ownership;`).length, 1);
  // Business function bodies are not split or matched.
  assert.deepEqual(findViolations(`CREATE FUNCTION audit() RETURNS trigger AS $body$ BEGIN PERFORM 1; RETURN NEW; END $body$ LANGUAGE plpgsql;`), []);
});
