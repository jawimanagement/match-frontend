import type { Write } from "./contracts";

export interface ApplicationRef { origin_node_id: string; group_id: string }
export interface IncomingApplication extends ApplicationRef {
  event_id: string; sequence: number; state: "received" | "applying" | "waiting_predecessor" | "conflict" | "needs_attention";
  attempts: number; max_attempts: number; claim_count: number; received_at: string; next_attempt_at: string; error_code: string | null;
}
export interface ApplicationPage { items: IncomingApplication[]; next: ApplicationRef | null }
export interface ApplicationAttempt { claim_number: number; outcome: string; started_at: string; finished_at: string | null; error_code: string | null }
export interface AttemptPage { items: ApplicationAttempt[]; next_before: number | null }
export interface DeliveryAttempt { ordinal: number; retry_cycle: number; attempt_number: number; status_check: boolean; outcome: string; started_at: string; finished_at: string | null; error_code: string | null }
export interface DeliveryAttemptPage { items: DeliveryAttempt[]; next_before: number | null }
export interface PullAttempt { claim_number: number; kind: "read" | "acknowledge"; outcome: string; started_at: string; finished_at: string | null; error_code: string | null }
export interface PullAttemptPage { items: PullAttempt[]; next_before: number | null }

/** Read safe operational metadata and request a new attempt without changing original event content. */
export interface PeerRecoveryApi {
  applications(after?: ApplicationRef, signal?: AbortSignal): Promise<ApplicationPage>;
  applicationHistory(ref: ApplicationRef, before?: number, signal?: AbortSignal): Promise<AttemptPage>;
  retryApplication: Write<ApplicationRef, { scheduled: boolean }>;
  forwardingHistory(id: string, before?: number, signal?: AbortSignal): Promise<DeliveryAttemptPage>;
  pullHistory(id: string, before?: number, signal?: AbortSignal): Promise<PullAttemptPage>;
}
