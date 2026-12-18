import type { Write } from "./contracts";
import type { PeerConfigurationApi } from "./peer-configuration";

/** The private service's sanitized read model; credentials never cross into the browser. */
export interface LogServiceStatus {
  control: { enabled: boolean; updated_at: string; updated_by: string | null };
  worker_id: string;
  version: string;
  state: "starting" | "installing" | "running" | "pausing" | "paused" | "degraded" | "stopping";
  started_at: string;
  last_heartbeat_at: string;
  delivery_available: boolean;
  delivery_message?: string;
  default_retry: { max_attempts: number; initial_delay_secs: number; max_delay_secs: number };
  databases: { id: string; name: string; enabled: boolean; database_name: string; table_count: number; max_attempts: number; bootstrap_status: string; bootstrap_error?: string }[];
  deliveries: Record<string, number>;
  peer_forwarding_counts?: Record<string, number>;
  peer_forwarding?: PeerForwardProgress[];
  cloud_subscriptions?: CloudSubscriptionProgress[];
  cloud_pulls?: CloudPullProgress[];
  snapshots?: SnapshotProgress[];
}

/** Recovery checkpoints omit event payloads, credentials and authorization details. */
export interface SnapshotProgress {
  id: string;
  direction: "export" | "import";
  peer_node_id: string;
  state: string;
  pages: number;
  total_pages: number;
  bytes: number;
  attempts: number;
  max_attempts: number;
  in_progress: boolean;
  error_code: string | null;
}

/** Cloud feed positions describe one immutable event subscription generation and its last durable subscriber receipt. */
export interface CloudSubscriptionProgress {
  id: string;
  generation: number;
  peer_node_id: string;
  enabled: boolean;
  revoked: boolean;
  snapshot_required: boolean;
  published_position: number;
  issued_position: number;
  received_position: number;
  applied_position: number;
  retained_from: number;
}

/** Download progress remains durable while scoring application or cloud connectivity is unavailable. */
export interface CloudPullProgress {
  id: string;
  peer_node_id: string;
  subscription_id: string;
  generation: number;
  enabled: boolean;
  revoked: boolean;
  snapshot_required: boolean;
  needs_attention: boolean;
  in_progress: boolean;
  received_position: number;
  applied_position: number;
  acknowledged_received: number;
  acknowledged_applied: number;
  attempts: number;
  max_attempts: number;
  connection_waits: number;
  last_poll_at: string | null;
  next_poll_at: string;
  error_code: string | null;
}

/** Remote receipt and last-observed application progress are separate from direct database-copy delivery. */
export interface PeerForwardProgress {
  id: string;
  peer_node_id: string;
  origin_node_id: string;
  group_id: string;
  event_id: string;
  sequence: number;
  state: string;
  attempts: number;
  max_attempts: number;
  connection_waits: number;
  remote_state: string | null;
  remote_checked_at: string | null;
  accepted_at: string | null;
  next_attempt_at: string | null;
  error_code: string | null;
}

/** Ports for live service status and durable operator control. */
export interface LogServiceApi {
  peers: PeerConfigurationApi;
  activate: Write<{ id: string; revision_id: string }, { scheduled: boolean }>;
  disable: Write<string, { disabled: boolean }>;
  retry: Write<string, { scheduled: boolean }>;
  deliveries(signal?: AbortSignal): Promise<DeliveryProgress[]>;
  tables(signal?: AbortSignal): Promise<DatabaseSourceTable[]>;
  database(id: string, signal?: AbortSignal): Promise<DatabaseIntegrationDetail>;
  testDatabase: Write<DatabaseIntegrationSettings, DatabaseConnectionTest>;
  saveDatabase: Write<DatabaseIntegrationSettings & { test_id: string }, DatabaseIntegrationDetail>;
  status(signal?: AbortSignal): Promise<LogServiceStatus>;
  control: Write<{ enabled: boolean }, LogServiceStatus>;
}

/** Connection input stays in the active form and is never persisted in browser storage. */
export interface DatabaseIntegrationSettings {
  id?: string;
  base_revision_id?: string;
  name: string;
  host: string;
  port: number;
  database_name: string;
  username: string;
  password?: string;
  use_stored_password: boolean;
  tls_mode: "disable" | "verify-full";
  connect_timeout_secs: number;
  tables: string[];
  max_attempts: number;
  initial_delay_secs: number;
  max_delay_secs: number;
}
export type DatabaseIntegrationDetail = Omit<DatabaseIntegrationSettings, "password" | "use_stored_password" | "base_revision_id"> & {
  id: string; revision_id: string; revision_number: number; password_set: boolean; enabled: boolean;
};
export interface DatabaseConnectionTest { test_id: string; passed: boolean; expires_at: string; error_code?: string; message: string }
export interface DatabaseSourceTable { name: string; schema: string; column_count: number }

/** Sanitized delivery state; source row data and credentials never appear in this model. */
export interface DeliveryProgress { id: string; database_name: string; table: string; status: string; attempts: number; maximum: number; cycle: number; error_code: string | null; error_message: string | null; next_attempt_at: string | null }
