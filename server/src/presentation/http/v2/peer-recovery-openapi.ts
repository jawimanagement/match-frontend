import z from "zod";
import { applicationPage, attemptPage } from "../../../shared/v2/peer-recovery";
import { peerConfirmationBody } from "../../../shared/v2/peer-configuration";

/** Describe bounded incoming recovery without an endpoint that changes a group's authority or contents. */
export function addPeerRecoveryOpenApi(paths: Record<string, unknown>, response: (schema: unknown) => unknown, errors: Record<string, unknown>) {
  const identity = { type: "string", pattern: "^[0-7][0-9A-HJKMNP-TV-Z]{25}$" };
  const base = "/log/service/peers/applications";
  const parameters = ["origin", "group"].map(name => ({ name, in: "path", required: true, schema: identity }));
  paths[base] = { get: { tags: ["Log Service"], summary: "Unresolved incoming updates, oldest acceptance first (50 per page)", security: [{ accessCookie: [] }],
    description: "Supply both cursor identities from next to continue. Applied updates are excluded; retry never skips an unresolved predecessor.",
    parameters: ["after_origin_node_id", "after_group_id"].map(name => ({ name, in: "query", required: false, schema: identity })),
    responses: { "200": response(z.toJSONSchema(applicationPage)), ...errors } } };
  paths[`${base}/{origin}/{group}/attempts`] = { get: { tags: ["Log Service"], summary: "Incoming processing attempt history, newest first (25 per page)", security: [{ accessCookie: [] }],
    parameters: [...parameters, { name: "before_claim", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 2147483647 } }],
    responses: { "200": response(z.toJSONSchema(attemptPage)), ...errors } } };
  paths[`${base}/{origin}/{group}/retry`] = { post: { tags: ["Log Service"], summary: "Requeue a failed incoming update after repairing its cause (super administrator)", security: [{ accessCookie: [], csrfHeader: [] }], parameters,
    description: "Only conflict/needs_attention updates without a worker claim are eligible. The same original content, receipts and complete history remain. Ownership, predecessor and schema checks run again. Incoming application must be enabled in the running service.",
    requestBody: { required: true, content: { "application/json": { schema: z.toJSONSchema(peerConfirmationBody) } } },
    responses: { "200": response(z.toJSONSchema(z.object({ scheduled: z.boolean() }))), ...errors } } };
}
