import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { LogServiceUseCases } from "../src/application/v2/log-service";
import { createLogServiceClient } from "../src/infrastructure/v2/log-service";
import type { UserInfo } from "../src/domain/v2/contracts";

const status = {
  control: { enabled: false, updated_at: "2026-11-22T12:00:00+07:00", updated_by: null },
  worker_id: "worker", version: "test", state: "paused", started_at: new Date().toISOString(),
  last_heartbeat_at: new Date().toISOString(), delivery_available: false,
  default_retry: { max_attempts: 3, initial_delay_secs: 5, max_delay_secs: 300 }, databases: [], deliveries: {},
};

/** Exercise the private boundary without using production credentials or changing a real control. */
test("service adapter forwards the verified actor and returns sanitized live state", async t => {
  const calls: { method: string; path: string; token: string | undefined; actor: string | undefined; body: string }[] = [];
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    calls.push({ method: req.method!, path: req.url!, token: req.headers.authorization, actor: req.headers["x-actor-id"] as string | undefined, body: Buffer.concat(chunks).toString() });
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(status));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const port = (server.address() as AddressInfo).port;
  const token = "a".repeat(48);
  const service = new LogServiceUseCases(createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${port}`, LOG_SERVICE_API_TOKEN: token }));
  const admin = { id: "01JAAAAAAAAAAAAAAAAAAAAAAA", roles_info: { level: 1 } } as UserInfo;
  assert.deepEqual(await service.status(admin), status);
  await service.setEnabled(true, admin);
  assert.equal(calls[0].path, "/v1/status");
  assert.equal(calls[1].method, "PUT");
  assert.equal(calls[1].path, "/v1/control");
  assert.equal(calls[1].actor, admin.id);
  assert.equal(calls[1].token, `Bearer ${token}`);
  assert.deepEqual(JSON.parse(calls[1].body), { enabled: true });
  assert.throws(() => service.status({ ...admin, roles_info: { ...admin.roles_info, level: 2 } }), /Super administrator required/);
  assert.equal(calls.length, 2);
});

/** Reject missing credentials and remote URLs before a request can leave the machine. */
test("service adapter rejects unconfigured connections without exposing secrets", async () => {
  for (const env of [{}, { LOG_SERVICE_URL: "http://example.com", LOG_SERVICE_API_TOKEN: "secret".repeat(10) }]) {
    await assert.rejects(createLogServiceClient(env).status(), { code: "LOG_SERVICE_NOT_CONFIGURED", status: 503 });
  }
});

/** Keep remote receipt/application observations while stripping any private peer fields. */
test("service adapter preserves safe peer forwarding progress independently of database deliveries", async t => {
  const progress = {
    id: "forwarding", peer_node_id: "peer", origin_node_id: "origin", group_id: "group", event_id: "event",
    sequence: 1, state: "delivered", attempts: 1, max_attempts: 3, connection_waits: 0,
    remote_state: "received", remote_checked_at: new Date().toISOString(),
    accepted_at: new Date().toISOString(), next_attempt_at: null, error_code: null,
  };
  const server = createServer((req, res) => {
    req.resume();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ...status, peer_forwarding_counts: { delivered: 1 },
      peer_forwarding: [{ ...progress, secret_ciphertext: "private", endpoint: "http://private" }] }));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const client = createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, LOG_SERVICE_API_TOKEN: "a".repeat(48) });
  const result = await client.status();
  assert.deepEqual(result.peer_forwarding, [progress]);
  assert.deepEqual(result.peer_forwarding_counts, { delivered: 1 });
  assert.deepEqual(result.deliveries, {});
  assert.equal(JSON.stringify(result).includes("private"), false);
});

/** Keep separate cloud cursor observations while filtering private connection and authorization fields. */
test("service adapter preserves sanitized cloud reception and application progress", async t => {
  const subscription = { id: "subscription", generation: 1, peer_node_id: "central", enabled: true, revoked: false,
    snapshot_required: false, published_position: 2, issued_position: 2, received_position: 2, applied_position: 1, retained_from: 1 };
  const pull = { id: "pull", peer_node_id: "cloud", subscription_id: "subscription", generation: 1, enabled: true, revoked: false,
    snapshot_required: false, needs_attention: false, in_progress: false, received_position: 2, applied_position: 1,
    acknowledged_received: 2, acknowledged_applied: 0, attempts: 0, max_attempts: 3, connection_waits: 1,
    last_poll_at: null, next_poll_at: new Date().toISOString(), error_code: "PEER_UNREACHABLE" };
  const snapshot = { id: "snapshot", direction: "import", peer_node_id: "cloud", state: "downloading", pages: 1, total_pages: 3,
    bytes: 1024, attempts: 0, max_attempts: 3, in_progress: false, error_code: null };
  const server = createServer((req, res) => {
    req.resume();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ...status, cloud_subscriptions: [{ ...subscription, scopes: ["private-scope"] }],
      cloud_pulls: [{ ...pull, endpoint_snapshot: "http://private", secret_ciphertext: "private" }],
      snapshots: [{ ...snapshot, manifest: { secret_ciphertext: "private" }, content: "private" }] }));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const client = createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, LOG_SERVICE_API_TOKEN: "a".repeat(48) });
  const result = await client.status();
  assert.deepEqual(result.cloud_subscriptions, [subscription]);
  assert.deepEqual(result.cloud_pulls, [pull]);
  assert.deepEqual(result.snapshots, [snapshot]);
  assert.equal(JSON.stringify(result).includes("private"), false);
});

/** Preserve actionable proof conflicts without returning credentials submitted in the request. */
test("integration proxy preserves safe connection-proof errors", async t => {
  const server = createServer((req, res) => {
    req.resume();
    res.writeHead(409, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "CONNECTION_TEST_REQUIRED", message: "Run a new connection test" }));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const client = createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, LOG_SERVICE_API_TOKEN: "a".repeat(48) });
  await assert.rejects(client.testDatabase({ name: "copy", host: "127.0.0.1", port: 5432, database_name: "copy", username: "worker", password: "private-value", use_stored_password: false, tls_mode: "disable", connect_timeout_secs: 5, tables: ["events"], max_attempts: 3, initial_delay_secs: 5, max_delay_secs: 300 }, "01JAAAAAAAAAAAAAAAAAAAAAAA"), { status: 409, code: "CONNECTION_TEST_REQUIRED", message: "Run a new connection test" });
});
