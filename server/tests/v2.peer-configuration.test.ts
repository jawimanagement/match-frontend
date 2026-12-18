import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { LogServiceUseCases } from "../src/application/v2/log-service";
import { createLogServiceClient } from "../src/infrastructure/v2/log-service";
import { buildOpenApi } from "../src/presentation/http/v2/openapi";
import { localNodeSettings, peerSettings, peerConfirmationBody, authorityAssignment, catalogScopeId, activationBody, adoptionBody, executionTransferBody } from "../src/shared/v2/peer-configuration";
import type { UserInfo } from "../src/domain/v2/contracts";
import { applicationPageQuery, attemptPageQuery, deliveryHistoryQuery, pullHistoryQuery } from "../src/shared/v2/peer-recovery";

const localId = "01M80TQZZWD6H6T8Q3KF7XHY32";
const peerId = "01M80TQZZWD6H6T8Q3KF7XHY33";
const revision = "01M80TQZZWD6H6T8Q3KF7XHY36";

/** Keep safe setup metadata while stripping stored credentials before the status reaches the browser. */
test("peer configuration proxy authorizes administrators and strips protected fields", async t => {
  const calls: { path: string; actor?: string; body: unknown }[] = [];
  const configuration = { configured_id: localId, local: { id: localId, name: "Desk", capabilities: ["centralized"], revision_id: revision }, peers: [],
    runtime: { listener: false, apply: false, forward: false, cloud: false, pull: false, snapshots: false, allow_http: false }, activation_ready: false, activation_concerns: ["Ownership provisioning pending"] };
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
    calls.push({ path: req.url!, actor: req.headers["x-actor-id"] as string | undefined, body: chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : undefined });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(req.url?.endsWith("/test") ? { passed: true, code: "IDENTITY_VERIFIED", message: "Identity verified" } : { ...configuration, secret_ciphertext: "private" }));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const client = createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, LOG_SERVICE_API_TOKEN: "a".repeat(48) });
  const service = new LogServiceUseCases(client).peers;
  const user = { id: localId, roles_info: { level: 1 } } as UserInfo;
  assert.throws(() => service.read({ ...user, roles_info: { ...user.roles_info, level: 2 } }), /Super administrator required/);
  assert.equal(calls.length, 0);
  const result = await service.read(user);
  assert.deepEqual(result, configuration);
  assert.equal(JSON.stringify(result).includes("private"), false);
  assert.equal((await service.testPeer(peerId, revision, user)).passed, true);
  assert.equal(calls[1].path, `/v1/peers/${peerId}/test`);
  assert.equal(calls[1].actor, localId);
  assert.deepEqual(calls[1].body, { revision_id: revision });
});

/** Derive Swagger from exact command schemas and retain explicit confirmation for sensitive setup actions. */
test("peer setup schemas and Swagger expose confirmed draft operations without activation bypass", () => {
  assert.equal(localNodeSettings.safeParse({ name: "Desk", capabilities: ["arena", "arena"], base_revision_id: "" }).success, false);
  assert.equal(peerSettings.safeParse({ id: peerId, name: "Recipient", capabilities: ["centralized"], endpoint: "https://scoring.example.com", event_ids: [], origin_node_ids: [peerId], base_revision_id: "" }).success, false);
  assert.equal(peerConfirmationBody.safeParse({ confirmed: false }).success, false);
  assert.equal(peerConfirmationBody.safeParse({ confirmed: true, extra: true }).success, false);
  const paths = buildOpenApi().paths;
  for (const path of ["/log/service/peers", "/log/service/peers/node", "/log/service/peers/{id}/test", "/log/service/peers/{id}/credential", "/log/service/peers/{id}/pause", "/log/service/peers/forwarding/{id}/retry"]) assert.ok(paths[path], path);
  assert.deepEqual((paths["/log/service/peers/{id}/activate"] as { post: { security: unknown } }).post.security, [{ accessCookie: [], csrfHeader: [] }]);
  assert.equal((paths["/log/service/peers/{id}/credential"] as { get?: unknown }).get, undefined);
});

/** Preserve exact original recovery identities and sanitized history through the trusted private adapter. */
test("incoming recovery proxy pages safely, confirms retries and authorizes every operation", async t => {
  const calls: { path: string; actor?: string; body: unknown }[] = [];
  const ref = { origin_node_id: peerId, group_id: revision };
  const now = new Date().toISOString();
  const queue = { items: [{ ...ref, event_id: localId, sequence: 1, state: "conflict", attempts: 1, max_attempts: 3, claim_count: 4, received_at: now, next_attempt_at: now, error_code: "AUTHORITY_MISMATCH" }], next: ref };
  const history = { items: [{ claim_number: 4, outcome: "conflict", started_at: now, finished_at: now, error_code: "AUTHORITY_MISMATCH" }], next_before: 4 };
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
    calls.push({ path: req.url!, actor: req.headers["x-actor-id"] as string | undefined, body: chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : undefined });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(req.url?.endsWith("/retry") ? { scheduled: true } : req.url?.includes("/attempts") ? { ...history, canonical_content: "private" } : { ...queue, secret_ciphertext: "private" }));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const service = new LogServiceUseCases(createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, LOG_SERVICE_API_TOKEN: "a".repeat(48) })).peers;
  const user = { id: localId, roles_info: { level: 1 } } as UserInfo;
  const other = { ...user, roles_info: { ...user.roles_info, level: 2 } };
  assert.throws(() => service.applications(undefined, other), /Super administrator required/);
  assert.throws(() => service.applicationHistory(ref, undefined, other), /Super administrator required/);
  assert.throws(() => service.retryApplication(ref, other), /Super administrator required/);
  assert.equal(calls.length, 0);
  assert.deepEqual(await service.applications(ref, user), queue);
  assert.deepEqual(await service.applicationHistory(ref, 4, user), history);
  assert.deepEqual(await service.retryApplication(ref, user), { scheduled: true });
  assert.equal(calls[0].path, `/v1/peers/applications?after_origin_node_id=${peerId}&after_group_id=${revision}`);
  assert.equal(calls[1].path, `/v1/peers/applications/${peerId}/${revision}/attempts?before_claim=4`);
  assert.equal(calls[2].actor, localId);
  assert.deepEqual(calls[2].body, { confirmed: true });
});

/** Keep pagination bounded and document the same protected recovery operations exposed at runtime. */
test("incoming recovery schemas and Swagger reject ambiguous cursors", () => {
  assert.equal(applicationPageQuery.safeParse({ after_group_id: revision }).success, false);
  assert.equal(applicationPageQuery.safeParse({ after_group_id: [revision, revision], after_origin_node_id: peerId }).success, false);
  for (const before_claim of ["0", "01", "2147483648", "1e2", "-1"]) assert.equal(attemptPageQuery.safeParse({ before_claim }).success, false);
  assert.deepEqual(attemptPageQuery.parse({ before_claim: "25" }), { before_claim: 25 });
  const paths = buildOpenApi().paths;
  assert.ok(paths["/log/service/peers/applications"]);
  assert.ok(paths["/log/service/peers/applications/{origin}/{group}/attempts"]);
  const retry = paths["/log/service/peers/applications/{origin}/{group}/retry"] as { post: { security: unknown } };
  assert.deepEqual(retry.post.security, [{ accessCookie: [], csrfHeader: [] }]);
});

/** Proxy the authority registry with administrator checks, exact assignments and stripped private fields. */
test("authority registry proxy assigns first owners and strips assignment provenance", async t => {
  const calls: { path: string; method?: string; actor?: string; body: unknown }[] = [];
  const now = new Date().toISOString();
  const registry = { installed: true, catalog_scope_id: catalogScopeId, fingerprint: "a".repeat(64), truncated: false,
    entries: [{ scope_id: catalogScopeId, ownership_scope: "planning", arena: 0, owner_node_id: localId, authority_epoch: 1, origin: "configured", assigned_at: now }],
    events: [{ id: peerId, name: "Open", arenas: 2, planning_owner_node_id: null }] };
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
    calls.push({ path: req.url!, method: req.method, actor: req.headers["x-actor-id"] as string | undefined, body: chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : undefined });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ...registry, entries: registry.entries.map(entry => ({ ...entry, assigned_by: localId })) }));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const service = new LogServiceUseCases(createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, LOG_SERVICE_API_TOKEN: "a".repeat(48) })).peers;
  const user = { id: localId, roles_info: { level: 1 } } as UserInfo;
  const other = { ...user, roles_info: { ...user.roles_info, level: 2 } };
  assert.throws(() => service.authorities(other), /Super administrator required/);
  assert.throws(() => service.assignAuthority({ scope_id: peerId, owner_node_id: localId }, other), /Super administrator required/);
  assert.equal(calls.length, 0);
  const read = await service.authorities(user);
  assert.deepEqual(read, registry);
  assert.equal(JSON.stringify(read).includes("assigned_by"), false);
  await service.assignAuthority({ scope_id: peerId, owner_node_id: localId }, user);
  assert.deepEqual(calls[1], { path: "/v1/peers/authorities", method: "POST", actor: localId, body: { scope_id: peerId, owner_node_id: localId } });
  assert.equal(authorityAssignment.safeParse({ scope_id: peerId, owner_node_id: localId, authority_epoch: 2 }).success, false);
  assert.equal(authorityAssignment.safeParse({ scope_id: peerId }).success, false);
  const paths = buildOpenApi().paths;
  const documented = paths["/log/service/peers/authorities"] as { get?: unknown; post?: { security: unknown } };
  assert.ok(documented.get);
  assert.deepEqual(documented.post?.security, [{ accessCookie: [], csrfHeader: [] }]);
  assert.equal(paths["/log/service/peers/authorities/{id}"], undefined);
});

/** Activation commands require confirmation, forward the verified actor and keep only documented fields. */
test("peer mode and activation proxies confirm commands and forward exact bodies", async t => {
  const calls: { path: string; actor?: string; body: unknown }[] = [];
  const mode = { installed: true, enabled: false, node_id: null, enabled_at: null, unbound: [{ kind: "events", count: 2 }], unbound_total: 2 };
  const activation = { route_revision_id: revision, grant_revision_id: revision, subscription_generation: 1, pull_id: null };
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
    calls.push({ path: req.url!, actor: req.headers["x-actor-id"] as string | undefined, body: chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : undefined });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(req.url?.endsWith("/activate") ? { ...activation, credential_revision_id: "private" } : req.url?.endsWith("/adopt") ? { scope_id: catalogScopeId, bound: 4 } : mode));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const service = new LogServiceUseCases(createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, LOG_SERVICE_API_TOKEN: "a".repeat(48) })).peers;
  const user = { id: localId, roles_info: { level: 1 } } as UserInfo;
  const other = { ...user, roles_info: { ...user.roles_info, level: 2 } };
  for (const call of [() => service.peerMode(other), () => service.adopt(catalogScopeId, other), () => service.enablePeerMode(other), () => service.activate(peerId, { revision_id: revision, cloud_generation: null, confirmed: true }, other)])
    assert.throws(call, /Super administrator required/);
  assert.equal(calls.length, 0);
  assert.deepEqual(await service.peerMode(user), mode);
  assert.deepEqual(await service.adopt(catalogScopeId, user), { scope_id: catalogScopeId, bound: 4 });
  await service.enablePeerMode(user);
  assert.deepEqual(await service.activate(peerId, { revision_id: revision, cloud_generation: null, confirmed: true }, user), activation);
  assert.deepEqual(calls.slice(1).map(call => [call.path, call.actor, call.body]), [
    ["/v1/peers/mode/adopt", localId, { scope_id: catalogScopeId, confirmed: true }],
    ["/v1/peers/mode/enable", localId, { confirmed: true }],
    [`/v1/peers/${peerId}/activate`, localId, { revision_id: revision, cloud_generation: null, confirmed: true }],
  ]);
  assert.equal(activationBody.safeParse({ revision_id: revision, cloud_generation: null, confirmed: false }).success, false);
  assert.equal(activationBody.safeParse({ revision_id: revision, confirmed: true }).success, false);
  assert.equal(adoptionBody.safeParse({ scope_id: catalogScopeId, confirmed: true, limit: 5 }).success, false);
  const transfer = { event_id: peerId, arena: 2, owner_node_id: localId, expected_epoch: 1, fence_sequence: null, confirmed: true as const };
  assert.equal(executionTransferBody.safeParse(transfer).success, true);
  assert.equal(executionTransferBody.safeParse({ ...transfer, arena: 0 }).success, false);
  assert.equal(executionTransferBody.safeParse({ ...transfer, fence_sequence: undefined }).success, false);
  const documented = buildOpenApi().paths["/log/service/peers/authorities/execution"] as { post: { security: unknown } };
  assert.deepEqual(documented.post.security, [{ accessCookie: [], csrfHeader: [] }]);
});

/** Delivery and pull histories page with exclusive cursors and require a super administrator. */
test("delivery and pull history proxies page safely", async t => {
  const calls: string[] = [];
  const now = new Date().toISOString();
  const server = createServer((req, res) => {
    calls.push(req.url!);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(req.url!.includes("/pulls/")
      ? { items: [{ claim_number: 3, kind: "read", outcome: "succeeded", started_at: now, finished_at: now, error_code: null, worker_id: "private" }], next_before: null }
      : { items: [{ ordinal: 10002, retry_cycle: 1, attempt_number: 2, status_check: false, outcome: "transient_error", started_at: now, finished_at: now, error_code: "PEER_UNREACHABLE" }], next_before: 10002 }));
  });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const service = new LogServiceUseCases(createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, LOG_SERVICE_API_TOKEN: "a".repeat(48) })).peers;
  const user = { id: localId, roles_info: { level: 1 } } as UserInfo;
  assert.throws(() => service.forwardingHistory(peerId, undefined, { ...user, roles_info: { level: 2 } } as UserInfo), /Super administrator required/);
  assert.equal((await service.forwardingHistory(peerId, 10002, user)).next_before, 10002);
  const pulls = await service.pullHistory(peerId, undefined, user);
  assert.equal(JSON.stringify(pulls).includes("worker_id"), false);
  assert.deepEqual(calls, [`/v1/peers/forwarding/${peerId}/attempts?before=10002`, `/v1/peers/pulls/${peerId}/attempts`]);
  assert.equal(deliveryHistoryQuery.safeParse({ before: "0" }).success, false);
  assert.equal(pullHistoryQuery.safeParse({ before_claim: "5", extra: "1" }).success, false);
});
