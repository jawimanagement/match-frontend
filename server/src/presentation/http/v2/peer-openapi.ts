import z from "zod";
import { addPeerRecoveryOpenApi } from "./peer-recovery-openapi";
import { deliveryAttemptPage, pullAttemptPage } from "../../../shared/v2/peer-recovery";
import { localNodeSettings, localNodeView, peerSettings, peerView, peerConfiguration, peerRevisionBody, peerProbeResult, peerConfirmationBody, peerCredential, authorityAssignment, authorityRegistry, peerModeView, adoptionBody, adoptionResult, activationBody, activationResult, executionTransferBody, transferResult } from "../../../shared/v2/peer-configuration";

/** Keep peer setup documentation derived from the same validated request and sanitized response schemas. */
export function addPeerOpenApi(paths: Record<string, unknown>, response: (schema: unknown) => unknown, errors: Record<string, unknown>) {
  addPeerRecoveryOpenApi(paths, response, errors);
  /** Convert the exact DTO schema used by this operation. */
  function schema(value: z.ZodType) { return z.toJSONSchema(value, { unrepresentable: "any", io: "input" }); }
  paths["/log/service/peers"] = { get: { tags: ["Log Service"], summary: "Node metadata, disabled peer drafts and activation concerns (super administrator)", security: [{ accessCookie: [] }], responses: { "200": response(schema(peerConfiguration)), ...errors } } };
  paths["/log/service/peers/authorities"] = { get: { tags: ["Log Service"], summary: "Authority registry, local event owners and configured-registry fingerprint (super administrator)", security: [{ accessCookie: [] }], responses: { "200": response(schema(authorityRegistry)), ...errors } } };
  for (const [path, output, cursor, summary] of [
    ["/log/service/peers/forwarding/{id}/attempts", deliveryAttemptPage, "before", "Attempt history of one outbound delivery, newest first (25 per page)"],
    ["/log/service/peers/pulls/{id}/attempts", pullAttemptPage, "before_claim", "Read/acknowledge claim history of one cloud pull, newest first (25 per page)"],
  ] as const) paths[path] = { get: { tags: ["Log Service"], summary, security: [{ accessCookie: [] }],
    parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", pattern: "^[0-7][0-9A-HJKMNP-TV-Z]{25}$" } }, { name: cursor, in: "query", required: false, schema: { type: "integer", minimum: 1 } }],
    responses: { "200": response(schema(output)), ...errors } } };
  paths["/log/service/peers/mode"] = { get: { tags: ["Log Service"], summary: "Ownership guard state and unbound record counts (super administrator)", security: [{ accessCookie: [] }], responses: { "200": response(schema(peerModeView)), ...errors } } };
  for (const [path, method, input, output, summary] of [
    ["/log/service/peers/authorities/execution", "post", executionTransferBody, transferResult, "Delegate an event arena's execution at epoch+1; run on the current owner first, then elsewhere with its fence sequence"],
    ["/log/service/peers/mode/adopt", "post", adoptionBody, adoptionResult, "Bind existing records of one scope whose planning owner is assigned (bounded batches)"],
    ["/log/service/peers/mode/enable", "post", peerConfirmationBody, peerModeView, "Enable ownership guards once every business record is bound"],
    ["/log/service/peers/{id}/activate", "post", activationBody, activationResult, "Activate a verified peer: fresh identity/registry check, then route, grant and cloud feed revisions"],
    ["/log/service/peers/authorities", "post", authorityAssignment, authorityRegistry, "Assign the first planning owner of an event or the shared catalog; changing an owner needs a fenced transfer"],
    ["/log/service/peers/node", "put", localNodeSettings, localNodeView, "Save local node labels and capabilities without changing its immutable source ID"],
    ["/log/service/peers", "post", peerSettings, peerView, "Save an inactive peer revision; token is write-only and no routing is activated"],
    ["/log/service/peers/{id}/test", "post", peerRevisionBody, peerProbeResult, "Verify the saved recipient identity; this does not grant event permissions"],
    ["/log/service/peers/{id}/credential", "post", peerConfirmationBody, peerCredential, "Issue a replacement incoming credential once; previous incoming credentials are revoked"],
    ["/log/service/peers/{id}/pause", "post", peerConfirmationBody, z.object({ paused: z.boolean() }), "Pause traffic while retaining accepted groups and frozen obligations"],
    ["/log/service/peers/forwarding/{id}/retry", "post", peerConfirmationBody, z.object({ scheduled: z.boolean() }), "Retry an attention-required delivery on its unchanged authorized destination"],
  ] as const) {
    const operation = { tags: ["Log Service"], summary, security: [{ accessCookie: [], csrfHeader: [] }],
      ...(path.includes("{id}") ? { parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", pattern: "^[0-7][0-9A-HJKMNP-TV-Z]{25}$" } }] } : {}),
      requestBody: { required: true, content: { "application/json": { schema: schema(input) } } }, responses: { "200": response(schema(output)), ...errors } };
    paths[path] = { ...(paths[path] as object || {}), [method]: operation };
  }
}
