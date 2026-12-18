import assert from "node:assert/strict";
import { test } from "node:test";
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { V2ApiError } from "../src/application/v2/contracts.ts";
import { createV2Client } from "../src/infrastructure/api/v2/client.ts";
import { peerConfigurationApi } from "../src/infrastructure/api/v2/peer-configuration.ts";

const ref = { origin_node_id: "01M80TQZZWD6H6T8Q3KF7XHY32", group_id: "01M80TQZZWD6H6T8Q3KF7XHY33" };

/** Build only a transport response; actual request serialization remains owned by the v2 adapter. */
function response(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse {
  return { config, status, statusText: String(status), headers: {}, data };
}

/** Ensure lazy/paginated reads retain cancellation and mutations use the existing cookie/CSRF boundary. */
test("incoming recovery transport preserves cursors, cancellation and confirmed prefix-scoped writes", async () => {
  const client = createV2Client({ baseURL: "http://localhost:3001/v2", readCsrf: () => "fixture-csrf" });
  const peers = peerConfigurationApi(client);
  const controller = new AbortController();
  const calls: InternalAxiosRequestConfig[] = [];
  client.defaults.adapter = async config => {
    calls.push(config);
    assert.equal(config.withCredentials, true);
    assert.equal(config.headers.get("Authorization"), undefined, "service credentials never belong in browser requests");
    return response(config, 200, { success: true, data: config.method === "post" ? { scheduled: true } : config.url?.endsWith("/attempts") ? { items: [], next_before: null } : { items: [], next: null } });
  };
  await peers.applications(ref, controller.signal);
  await peers.applicationHistory(ref, 25, controller.signal);
  assert.equal(calls[0].url, "/log/service/peers/applications");
  assert.deepEqual(calls[0].params, { after_origin_node_id: ref.origin_node_id, after_group_id: ref.group_id });
  assert.equal(calls[0].signal, controller.signal);
  assert.equal(calls[1].url, `/log/service/peers/applications/${ref.origin_node_id}/${ref.group_id}/attempts`);
  assert.deepEqual(calls[1].params, { before_claim: 25 });
  assert.equal(calls[1].signal, controller.signal);
  assert.deepEqual(await peers.retryApplication.execute(ref), { scheduled: true });
  assert.deepEqual(peers.retryApplication.invalidates, ["log_service"]);
  assert.equal(calls[2].method, "post");
  assert.equal(calls[2].url, `/log/service/peers/applications/${ref.origin_node_id}/${ref.group_id}/retry`);
  assert.equal(calls[2].headers.get("X-CSRF-Token"), "fixture-csrf");
  assert.deepEqual(JSON.parse(calls[2].data), { confirmed: true });
});

/** Keep a stale/conflicting retry as an actionable error instead of reporting application success or retrying auth. */
test("incoming recovery transport preserves failed-confirmation diagnostics", async () => {
  const client = createV2Client({ baseURL: "http://localhost:3001/v2", readCsrf: () => "fixture-csrf" });
  const peers = peerConfigurationApi(client);
  let requests = 0;
  client.defaults.adapter = async config => {
    requests++;
    throw new AxiosError("Conflict", AxiosError.ERR_BAD_REQUEST, config, undefined,
      response(config, 409, { success: false, error: "RETRY_NOT_AVAILABLE", message: "Reload the current state" }));
  };
  await assert.rejects(peers.retryApplication.execute(ref), (error: unknown) => error instanceof V2ApiError && error.code === "RETRY_NOT_AVAILABLE" && error.status === 409);
  assert.equal(requests, 1, "failed recovery must not be automatically replayed");
});

/** Registry reads keep cancellation; first-owner assignment uses CSRF and invalidates only Log Service reads. */
test("authority registry transport reads with cancellation and assigns through the protected write", async () => {
  const client = createV2Client({ baseURL: "http://localhost:3001/v2", readCsrf: () => "fixture-csrf" });
  const peers = peerConfigurationApi(client);
  const controller = new AbortController();
  const calls: InternalAxiosRequestConfig[] = [];
  const registry = { installed: true, catalog_scope_id: "00000000000000000000000000", fingerprint: "a".repeat(64), entries: [], events: [], truncated: false };
  client.defaults.adapter = async config => { calls.push(config); return response(config, 200, { success: true, data: registry }); };
  assert.deepEqual(await peers.authorities(controller.signal), registry);
  assert.equal(calls[0].url, "/log/service/peers/authorities");
  assert.equal(calls[0].signal, controller.signal);
  assert.equal(calls[0].params, undefined);
  const assignment = { scope_id: "00000000000000000000000000", owner_node_id: ref.origin_node_id };
  assert.deepEqual(await peers.assignAuthority.execute(assignment), registry);
  assert.deepEqual(peers.assignAuthority.invalidates, ["log_service"]);
  assert.equal(calls[1].method, "post");
  assert.equal(calls[1].headers.get("X-CSRF-Token"), "fixture-csrf");
  assert.deepEqual(JSON.parse(calls[1].data), assignment);
});

/** Activation commands always send explicit confirmation through the CSRF-protected v2 boundary. */
test("peer mode and activation transport confirm every command", async () => {
  const client = createV2Client({ baseURL: "http://localhost:3001/v2", readCsrf: () => "fixture-csrf" });
  const peers = peerConfigurationApi(client);
  const calls: InternalAxiosRequestConfig[] = [];
  client.defaults.adapter = async config => { calls.push(config); return response(config, 200, { success: true, data: {} }); };
  await peers.peerMode();
  await peers.adopt.execute("00000000000000000000000000");
  await peers.enablePeerMode.execute(undefined);
  await peers.activatePeer.execute({ id: ref.origin_node_id, revision_id: ref.group_id, cloud_generation: null });
  assert.deepEqual(calls.map(call => [call.method, call.url]), [
    ["get", "/log/service/peers/mode"], ["post", "/log/service/peers/mode/adopt"], ["post", "/log/service/peers/mode/enable"], ["post", `/log/service/peers/${ref.origin_node_id}/activate`],
  ]);
  assert.deepEqual(JSON.parse(calls[1].data), { scope_id: "00000000000000000000000000", confirmed: true });
  assert.deepEqual(JSON.parse(calls[2].data), { confirmed: true });
  assert.deepEqual(JSON.parse(calls[3].data), { revision_id: ref.group_id, cloud_generation: null, confirmed: true });
  for (const call of calls.slice(1)) assert.equal(call.headers.get("X-CSRF-Token"), "fixture-csrf");
  for (const action of [peers.adopt, peers.enablePeerMode, peers.activatePeer]) assert.deepEqual(action.invalidates, ["log_service"]);
});

/** Delivery and pull histories send their own exclusive cursors and keep cancellation. */
test("delivery and pull history transport uses the documented cursors", async () => {
  const client = createV2Client({ baseURL: "http://localhost:3001/v2", readCsrf: () => "fixture-csrf" });
  const peers = peerConfigurationApi(client);
  const controller = new AbortController();
  const calls: InternalAxiosRequestConfig[] = [];
  client.defaults.adapter = async config => { calls.push(config); return response(config, 200, { success: true, data: { items: [], next_before: null } }); };
  await peers.forwardingHistory(ref.group_id, 10002, controller.signal);
  await peers.pullHistory(ref.group_id, undefined, controller.signal);
  assert.equal(calls[0].url, `/log/service/peers/forwarding/${ref.group_id}/attempts`);
  assert.deepEqual(calls[0].params, { before: 10002 });
  assert.equal(calls[1].url, `/log/service/peers/pulls/${ref.group_id}/attempts`);
  assert.equal(calls[1].params, undefined);
  assert.equal(calls[0].signal, controller.signal);
});
