import z from "zod";
import { databaseIntegrationDetail, databaseIntegrationTables, databaseIntegrationTestResult } from "../../shared/v2/database-integrations";
import type { LogServicePort } from "../../application/v2/log-service";
import { ApiError } from "../../domain/v2/contracts";
import { deliveryProgressSchema, logServiceStatusSchema } from "../../shared/v2/log-service";
import { peerConfiguration, peerView, localNodeView, peerProbeResult, peerCredential, authorityRegistry, peerModeView, adoptionResult, activationResult, transferResult } from "../../shared/v2/peer-configuration";
import { applicationPage, attemptPage, deliveryAttemptPage, pullAttemptPage } from "../../shared/v2/peer-recovery";

/** Bind one trusted loopback endpoint; credentials remain in backend environment variables. */
export function createLogServiceClient(env: NodeJS.ProcessEnv): LogServicePort {
  const base = env.LOG_SERVICE_URL ?? "http://127.0.0.1:3010";
  const token = env.LOG_SERVICE_API_TOKEN;
  let endpoint: URL | undefined;
  try {
    const parsed = new URL(base);
    if (parsed.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)
      && parsed.pathname === "/" && !parsed.search && !parsed.hash && !parsed.username && !parsed.password)
      endpoint = parsed;
  } catch { /* Report a safe configuration error when the operator opens this page. */ }

  /** Forward a bounded management call without browser cookies, redirects, or upstream secrets. */
  async function request<T>(path: string, schema: z.ZodType<T>, body?: unknown, actorId?: string, method = "POST"): Promise<T> {
    if (!endpoint || !token || token.length < 32)
      throw new ApiError(503, "LOG_SERVICE_NOT_CONFIGURED", "Log Service connection is not configured");
    try {
      const response = await fetch(new URL(path, endpoint), {
        method: body === undefined ? "GET" : method,
        redirect: "error",
        signal: AbortSignal.timeout(path.startsWith("/v1/databases") ? 25000 : path.startsWith("/v1/peers") ? 15000 : 6000),
        headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { "Content-Type": "application/json", "X-Actor-ID": actorId! }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!response.body) throw new Error("Empty service response");
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > 1024 * 1024) throw new Error("Service response is too large");
          chunks.push(value);
        }
      } finally { await reader.cancel(); }
      const result: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      if (!response.ok) {
        const safe = z.object({ error: z.string().max(80), message: z.string().max(500) }).safeParse(result);
        if (safe.success && [400, 404, 409, 429, 503].includes(response.status))
          throw new ApiError(response.status, safe.data.error, safe.data.message);
        throw new Error("Service rejected the request");
      }
      return schema.parse(result);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(503, "LOG_SERVICE_UNAVAILABLE", "Log Service is unavailable. Check that it is running and its connection settings match.");
    }
  }
  return {
    peerConfiguration: () => request("/v1/peers", peerConfiguration),
    saveLocalNode: (input, actor) => request("/v1/peers/node", localNodeView, input, actor, "PUT"),
    savePeer: (input, actor) => request("/v1/peers", peerView, input, actor),
    testPeer: (id, revision, actor) => request(`/v1/peers/${encodeURIComponent(id)}/test`, peerProbeResult, { revision_id: revision }, actor),
    issuePeerCredential: (id, actor) => request(`/v1/peers/${encodeURIComponent(id)}/credential`, peerCredential, { confirmed: true }, actor),
    pausePeer: (id, actor) => request(`/v1/peers/${encodeURIComponent(id)}/pause`, z.object({ paused: z.boolean() }), { confirmed: true }, actor),
    retryPeerForward: (id, actor) => request(`/v1/peers/forwarding/${encodeURIComponent(id)}/retry`, z.object({ scheduled: z.boolean() }), { confirmed: true }, actor),
    incomingApplications: after => request(`/v1/peers/applications${after ? `?${new URLSearchParams({ after_origin_node_id: after.origin_node_id, after_group_id: after.group_id })}` : ""}`, applicationPage),
    applicationHistory: (ref, before) => request(`/v1/peers/applications/${encodeURIComponent(ref.origin_node_id)}/${encodeURIComponent(ref.group_id)}/attempts${before === undefined ? "" : `?before_claim=${before}`}`, attemptPage),
    peerAuthorities: () => request("/v1/peers/authorities", authorityRegistry),
    assignPeerAuthority: (input, actor) => request("/v1/peers/authorities", authorityRegistry, input, actor),
    peerMode: () => request("/v1/peers/mode", peerModeView),
    adoptPeerScope: (scope, actor) => request("/v1/peers/mode/adopt", adoptionResult, { scope_id: scope, confirmed: true }, actor),
    enablePeerMode: actor => request("/v1/peers/mode/enable", peerModeView, { confirmed: true }, actor),
    activatePeer: (id, input, actor) => request(`/v1/peers/${encodeURIComponent(id)}/activate`, activationResult, input, actor),
    transferExecution: (input, actor) => request("/v1/peers/authorities/execution", transferResult, input, actor),
    forwardingHistory: (id, before) => request(`/v1/peers/forwarding/${encodeURIComponent(id)}/attempts${before === undefined ? "" : `?before=${before}`}`, deliveryAttemptPage),
    pullHistory: (id, before) => request(`/v1/peers/pulls/${encodeURIComponent(id)}/attempts${before === undefined ? "" : `?before_claim=${before}`}`, pullAttemptPage),
    retryIncomingApplication: (ref, actor) => request(`/v1/peers/applications/${encodeURIComponent(ref.origin_node_id)}/${encodeURIComponent(ref.group_id)}/retry`, z.object({ scheduled: z.boolean() }), { confirmed: true }, actor),
    activate: (id, revisionId, actor) => request(`/v1/databases/${encodeURIComponent(id)}/activate`, z.object({ scheduled: z.boolean() }), { revision_id: revisionId }, actor),
    disable: (id, actor) => request(`/v1/databases/${encodeURIComponent(id)}/disable`, z.object({ disabled: z.boolean() }), {}, actor),
    retry: (id, actor) => request(`/v1/deliveries/${encodeURIComponent(id)}/retry`, z.object({ scheduled: z.boolean() }), {}, actor),
    deliveries: () => request("/v1/deliveries", deliveryProgressSchema),
    /** Read catalog metadata without source row data. */
    tables: () => request("/v1/databases/tables", databaseIntegrationTables),
    /** Return editable non-secret identifiers from the active revision. */
    database: id => request(`/v1/databases/${encodeURIComponent(id)}`, databaseIntegrationDetail),
    /** Submit credentials only to the private trusted service boundary. */
    testDatabase: (input, actor) => request("/v1/databases/test", databaseIntegrationTestResult, input, actor),
    /** Persist a tested revision and keep queued work bound to previous revisions. */
    saveDatabase: (input, actor) => request("/v1/databases", databaseIntegrationDetail, input, actor),
    /** Read the service's own database-backed state. */
    status: () => request("/v1/status", logServiceStatusSchema),
    /** Forward only the validated control and verified actor. */
    setEnabled: (enabled, actorId) => request("/v1/control", logServiceStatusSchema, { enabled }, actorId, "PUT"),
  };
}
