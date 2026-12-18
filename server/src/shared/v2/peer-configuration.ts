import z from "zod";
import { workflowId } from "./competition-schemas";

export const nodeCapabilities = z.array(z.enum(["arena", "centralized", "cloud"])).min(1).max(3).refine(value => new Set(value).size === value.length, "Capabilities must be unique");
export const localNodeSettings = z.object({ name: z.string().trim().min(1).max(100), capabilities: nodeCapabilities, base_revision_id: z.union([workflowId, z.literal("")]) }).strict();
export const localNodeView = z.object({ id: workflowId, name: z.string(), capabilities: nodeCapabilities, revision_id: z.string() });
export const peerSettings = z.object({
  id: workflowId, name: z.string().trim().min(1).max(100), capabilities: nodeCapabilities,
  endpoint: z.url().max(2048), event_ids: z.array(workflowId).min(1).max(128), origin_node_ids: z.array(workflowId).min(1).max(256),
  token: z.string().max(100).default(""), use_stored_token: z.boolean().default(false), base_revision_id: z.union([workflowId, z.literal("")]),
}).strict();
export const peerView = z.object({
  id: workflowId, name: z.string(), capabilities: nodeCapabilities, endpoint: z.string(), revision_id: z.string(),
  event_ids: z.array(workflowId), origin_node_ids: z.array(workflowId), enabled: z.boolean(), revoked: z.boolean(),
  has_outbound_token: z.boolean(), has_inbound_token: z.boolean(), tested_at: z.iso.datetime({ offset: true }).nullable(), test_code: z.string().nullable(),
});
export const peerConfiguration = z.object({
  configured_id: z.string(), local: localNodeView.nullable(), peers: z.array(peerView).max(100),
  runtime: z.object({ listener: z.boolean(), apply: z.boolean(), forward: z.boolean(), cloud: z.boolean(), pull: z.boolean(), snapshots: z.boolean(), allow_http: z.boolean() }),
  activation_ready: z.boolean(), activation_concerns: z.array(z.string()),
});
export const peerProbeResult = z.object({ passed: z.boolean(), code: z.string(), message: z.string() });
export const peerCredential = z.object({ id: workflowId, token: z.string().max(100), expires_at: z.iso.datetime({ offset: true }) });
export const peerRevisionBody = z.object({ revision_id: workflowId }).strict();
export const peerConfirmationBody = z.object({ confirmed: z.literal(true) }).strict();
/** Reserved scope for shared catalogs (athletes, categories, age groups, weight classes, weights). */
export const catalogScopeId = "00000000000000000000000000";
export const authorityAssignment = z.object({ scope_id: workflowId, owner_node_id: workflowId }).strict();
export const authorityView = z.object({
  scope_id: workflowId, ownership_scope: z.enum(["planning", "execution"]), arena: z.number().int().min(0), owner_node_id: workflowId,
  authority_epoch: z.number().int().min(1), origin: z.enum(["configured", "derived"]), assigned_at: z.iso.datetime({ offset: true }),
});
export const authorityEvent = z.object({ id: z.string().max(64), name: z.string().max(500), arenas: z.number().int().nullable(), planning_owner_node_id: workflowId.nullable() });
export const authorityRegistry = z.object({
  installed: z.boolean(), catalog_scope_id: z.literal(catalogScopeId), fingerprint: z.string().regex(/^(|[0-9a-f]{64})$/),
  entries: z.array(authorityView).max(500), events: z.array(authorityEvent).max(200), truncated: z.boolean(),
});

export type LocalNodeSettings = z.infer<typeof localNodeSettings>;
export type LocalNodeView = z.infer<typeof localNodeView>;
export type PeerSettings = z.infer<typeof peerSettings>;
export type PeerView = z.infer<typeof peerView>;
export type PeerConfiguration = z.infer<typeof peerConfiguration>;
export type PeerProbeResult = z.infer<typeof peerProbeResult>;
export type PeerCredential = z.infer<typeof peerCredential>;
export const peerModeView = z.object({
  installed: z.boolean(), enabled: z.boolean(), node_id: workflowId.nullable(), enabled_at: z.iso.datetime({ offset: true }).nullable(),
  unbound: z.array(z.object({ kind: z.string().max(64), count: z.number().int().min(0) })).max(64), unbound_total: z.number().int().min(0),
});
export const adoptionBody = z.object({ scope_id: workflowId, confirmed: z.literal(true) }).strict();
export const adoptionResult = z.object({ scope_id: workflowId, bound: z.number().int().min(0) });
export const activationBody = z.object({ revision_id: workflowId, cloud_generation: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER).nullable(), confirmed: z.literal(true) }).strict();
export const activationResult = z.object({ route_revision_id: workflowId, grant_revision_id: workflowId, subscription_generation: z.number().int().min(1).nullable(), pull_id: workflowId.nullable() });
export const executionTransferBody = z.object({
  event_id: workflowId, arena: z.number().int().min(1).max(1000), owner_node_id: workflowId, expected_epoch: z.number().int().min(1),
  fence_sequence: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable(), confirmed: z.literal(true),
}).strict();
export const transferResult = z.object({
  event_id: workflowId, arena: z.number().int(), previous_owner_node_id: workflowId, owner_node_id: workflowId,
  authority_epoch: z.number().int().min(1), fence_sequence: z.number().int().min(0), records_moved: z.number().int().min(0),
});
export type ExecutionTransferBody = z.infer<typeof executionTransferBody>;
export type TransferResult = z.infer<typeof transferResult>;
export type PeerModeView = z.infer<typeof peerModeView>;
export type AdoptionResult = z.infer<typeof adoptionResult>;
export type ActivationBody = z.infer<typeof activationBody>;
export type ActivationResult = z.infer<typeof activationResult>;
export type AuthorityAssignment = z.infer<typeof authorityAssignment>;
export type AuthorityRegistry = z.infer<typeof authorityRegistry>;
