import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { TestContext } from "node:test";
import { ulid } from "ulid";
import { PeerConfigurationUseCases } from "../../src/application/v2/peer-configuration";
import { createLogServiceClient } from "../../src/infrastructure/v2/log-service";

/** Stand in only for the private Go listener; cookie/CSRF guards, proxy and DTO validation stay real. */
export async function peerRecoveryFixture(t: TestContext) {
  const ref = { origin_node_id: ulid(), group_id: ulid() };
  const now = new Date().toISOString();
  const calls: { method: string; path: string; actor: string | undefined }[] = [];
  const state = { retried: false, offline: false };
  const token = "fixture-management-token-".repeat(3);
  const server = createServer(async (req, res) => {
    assert.equal(req.headers.authorization, `Bearer ${token}`);
    assert.equal(req.headers.cookie, undefined, "browser session cookies must not reach the private service");
    calls.push({ method: req.method!, path: req.url!, actor: req.headers["x-actor-id"] as string | undefined });
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    res.setHeader("Content-Type", "application/json");
    if (state.offline) { res.writeHead(503); res.end(JSON.stringify({ error: "PEER_CONFIGURATION_UNAVAILABLE", message: "Peer configuration is unavailable" })); return; }
    if (req.method === "POST") {
      assert.equal(req.url, `/v1/peers/applications/${ref.origin_node_id}/${ref.group_id}/retry`);
      assert.deepEqual(JSON.parse(Buffer.concat(chunks).toString()), { confirmed: true });
      res.writeHead(state.retried ? 409 : 200);
      res.end(JSON.stringify(state.retried ? { error: "RETRY_NOT_AVAILABLE", message: "Reload the current state" } : { scheduled: true }));
      state.retried = true;
      return;
    }
    if (req.url?.includes("/attempts")) {
      assert.equal(req.url, `/v1/peers/applications/${ref.origin_node_id}/${ref.group_id}/attempts`);
      res.end(JSON.stringify({ items: [{ claim_number: 1, outcome: "conflict", started_at: now, finished_at: now, error_code: "AUTHORITY_MISMATCH", row_data: "private" }], next_before: null }));
      return;
    }
    assert.equal(req.url, "/v1/peers/applications");
    res.end(JSON.stringify({ items: [{ ...ref, event_id: ref.origin_node_id, sequence: 1, state: state.retried ? "received" : "conflict", attempts: state.retried ? 0 : 1, max_attempts: 3,
      claim_count: 1, received_at: now, next_attempt_at: now, error_code: state.retried ? null : "AUTHORITY_MISMATCH", canonical_content: "private" }], next: null, secret_ciphertext: "private" }));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const client = createLogServiceClient({ LOG_SERVICE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, LOG_SERVICE_API_TOKEN: token });
  return { peers: new PeerConfigurationUseCases(client), ref, calls, state };
}
