import type { Write } from "./contracts";
import type { PeerRecoveryApi } from "./peer-recovery";

export type NodeCapability = "arena" | "centralized" | "cloud";
export interface LocalNodeSettings { name: string; capabilities: NodeCapability[]; base_revision_id: string }
export interface LocalNodeView { id: string; name: string; capabilities: NodeCapability[]; revision_id: string }
export interface PeerSettings {
  id: string; name: string; capabilities: NodeCapability[]; endpoint: string; event_ids: string[]; origin_node_ids: string[];
  token: string; use_stored_token: boolean; base_revision_id: string;
}
export interface PeerView {
  id: string; name: string; capabilities: NodeCapability[]; endpoint: string; revision_id: string; event_ids: string[]; origin_node_ids: string[];
  enabled: boolean; revoked: boolean; has_outbound_token: boolean; has_inbound_token: boolean; tested_at: string | null; test_code: string | null;
}
export interface PeerConfiguration {
  configured_id: string; local: LocalNodeView | null; peers: PeerView[];
  runtime: { listener: boolean; apply: boolean; forward: boolean; cloud: boolean; pull: boolean; snapshots: boolean; allow_http: boolean };
  activation_ready: boolean; activation_concerns: string[];
}
export interface PeerCredential { id: string; token: string; expires_at: string }
export interface PeerProbeResult { passed: boolean; code: string; message: string }
/** Reserved scope for shared catalogs; it is selected in peer drafts like an event but is never an events row. */
export const catalogScopeId = "00000000000000000000000000";
export interface AuthorityView {
  scope_id: string; ownership_scope: "planning" | "execution"; arena: number; owner_node_id: string;
  authority_epoch: number; origin: "configured" | "derived"; assigned_at: string;
}
export interface AuthorityEvent { id: string; name: string; arenas: number | null; planning_owner_node_id: string | null }
export interface AuthorityRegistry {
  installed: boolean; catalog_scope_id: string; fingerprint: string; entries: AuthorityView[]; events: AuthorityEvent[]; truncated: boolean;
}
export interface AuthorityAssignment { scope_id: string; owner_node_id: string }
export interface PeerModeView {
  installed: boolean; enabled: boolean; node_id: string | null; enabled_at: string | null;
  unbound: { kind: string; count: number }[]; unbound_total: number;
}
export interface ExecutionTransferInput { event_id: string; arena: number; owner_node_id: string; expected_epoch: number; fence_sequence: number | null; confirmed: true }
export interface TransferResult { event_id: string; arena: number; previous_owner_node_id: string; owner_node_id: string; authority_epoch: number; fence_sequence: number; records_moved: number }
export interface AdoptionResult { scope_id: string; bound: number }
export interface ActivationInput { id: string; revision_id: string; cloud_generation: number | null }
export interface ActivationResult { route_revision_id: string; grant_revision_id: string; subscription_generation: number | null; pull_id: string | null }

/** Peer drafts and identity probes are separate from ownership activation and replication effects. */
export interface PeerConfigurationApi extends PeerRecoveryApi {
  read(signal?: AbortSignal): Promise<PeerConfiguration>;
  saveLocal: Write<LocalNodeSettings, LocalNodeView>;
  savePeer: Write<PeerSettings, PeerView>;
  testPeer: Write<{ id: string; revision_id: string }, PeerProbeResult>;
  issueCredential: Write<string, PeerCredential>;
  pausePeer: Write<string, { paused: boolean }>;
  retryForward: Write<string, { scheduled: boolean }>;
  authorities(signal?: AbortSignal): Promise<AuthorityRegistry>;
  assignAuthority: Write<AuthorityAssignment, AuthorityRegistry>;
  peerMode(signal?: AbortSignal): Promise<PeerModeView>;
  adopt: Write<string, AdoptionResult>;
  enablePeerMode: Write<undefined, PeerModeView>;
  activatePeer: Write<ActivationInput, ActivationResult>;
  transferExecution: Write<ExecutionTransferInput, TransferResult>;
}
