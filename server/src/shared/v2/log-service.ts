import z from "zod";

export const logServiceControlBody = z.object({ enabled: z.boolean() }).strict();
export const logServiceStatusSchema = z.object({
  control: z.object({ enabled: z.boolean(), updated_at: z.iso.datetime({ offset: true }), updated_by: z.string().nullable() }),
  worker_id: z.string(),
  version: z.string(),
  state: z.enum(["starting", "installing", "running", "pausing", "paused", "degraded", "stopping"]),
  started_at: z.iso.datetime({ offset: true }),
  last_heartbeat_at: z.iso.datetime({ offset: true }),
  delivery_available: z.boolean(),
  delivery_message: z.string().optional(),
  default_retry: z.object({ max_attempts: z.number().int(), initial_delay_secs: z.number().int(), max_delay_secs: z.number().int() }),
  databases: z.array(z.object({ id: z.string(), name: z.string(), enabled: z.boolean(), database_name: z.string(), table_count: z.number().int(), max_attempts: z.number().int(), bootstrap_status: z.string(), bootstrap_error: z.string().optional() })),
  deliveries: z.record(z.string(), z.number().int().nonnegative()),
  peer_forwarding_counts: z.record(z.string(), z.number().int().nonnegative()).optional(),
  snapshots: z.array(z.object({
    id: z.string(), direction: z.enum(["export", "import"]), peer_node_id: z.string(), state: z.string(),
    pages: z.number().int().nonnegative(), total_pages: z.number().int().nonnegative(), bytes: z.number().int().nonnegative(),
    attempts: z.number().int().nonnegative(), max_attempts: z.number().int().positive(), in_progress: z.boolean(), error_code: z.string().nullable(),
  })).max(100).optional(),
  cloud_subscriptions: z.array(z.object({
    id: z.string(), generation: z.number().int().positive(), peer_node_id: z.string(),
    enabled: z.boolean(), revoked: z.boolean(), snapshot_required: z.boolean(),
    published_position: z.number().int().nonnegative(), issued_position: z.number().int().nonnegative(),
    received_position: z.number().int().nonnegative(), applied_position: z.number().int().nonnegative(),
    retained_from: z.number().int().positive(),
  })).max(100).optional(),
  cloud_pulls: z.array(z.object({
    id: z.string(), peer_node_id: z.string(), subscription_id: z.string(), generation: z.number().int().positive(),
    enabled: z.boolean(), revoked: z.boolean(), snapshot_required: z.boolean(), needs_attention: z.boolean(), in_progress: z.boolean(),
    received_position: z.number().int().nonnegative(), applied_position: z.number().int().nonnegative(),
    acknowledged_received: z.number().int().nonnegative(), acknowledged_applied: z.number().int().nonnegative(),
    attempts: z.number().int().nonnegative(), max_attempts: z.number().int().positive(), connection_waits: z.number().int().nonnegative(),
    last_poll_at: z.iso.datetime({ offset: true }).nullable(), next_poll_at: z.iso.datetime({ offset: true }), error_code: z.string().nullable(),
  })).max(100).optional(),
  peer_forwarding: z.array(z.object({
    id: z.string(), peer_node_id: z.string(), origin_node_id: z.string(), group_id: z.string(),
    event_id: z.string(), sequence: z.number().int().positive(), state: z.string(),
    attempts: z.number().int().nonnegative(), max_attempts: z.number().int().positive(),
    connection_waits: z.number().int().nonnegative(), remote_state: z.string().nullable(),
    remote_checked_at: z.iso.datetime({ offset: true }).nullable(),
    accepted_at: z.iso.datetime({ offset: true }).nullable(),
    next_attempt_at: z.iso.datetime({ offset: true }).nullable(), error_code: z.string().nullable(),
  })).max(100).optional(),
});
export type LogServiceStatus = z.infer<typeof logServiceStatusSchema>;

export const deliveryProgressSchema = z.array(z.object({ id: z.string(), database_name: z.string(), table: z.string(), status: z.string(), attempts: z.number(), maximum: z.number(), cycle: z.number(), error_code: z.string().nullable(), error_message: z.string().nullable(), next_attempt_at: z.iso.datetime({ offset: true }).nullable() }));
export type DeliveryProgress = z.infer<typeof deliveryProgressSchema>;
