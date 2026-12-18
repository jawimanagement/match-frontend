import z from "zod";
import { workflowId } from "./competition-schemas";

export const applicationRef = z.object({ origin_node_id: workflowId, group_id: workflowId }).strict();
export const applicationPageQuery = z.object({ after_origin_node_id: workflowId.optional(), after_group_id: workflowId.optional() }).strict()
  .refine(value => !!value.after_origin_node_id === !!value.after_group_id, "Both cursor identities are required");
export const attemptPageQuery = z.object({ before_claim: z.string().regex(/^[1-9]\d{0,9}$/).transform(Number).pipe(z.number().int().max(2147483647)).optional() }).strict();
export const incomingApplication = applicationRef.strip().extend({
  event_id: workflowId, sequence: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  state: z.enum(["received", "applying", "waiting_predecessor", "conflict", "needs_attention"]),
  attempts: z.number().int().nonnegative(), max_attempts: z.number().int().positive(), claim_count: z.number().int().nonnegative(),
  received_at: z.iso.datetime({ offset: true }), next_attempt_at: z.iso.datetime({ offset: true }), error_code: z.string().max(100).nullable(),
});
export const applicationPage = z.object({ items: z.array(incomingApplication).max(50), next: applicationRef.nullable() });
export const applicationAttempt = z.object({ claim_number: z.number().int().positive(), outcome: z.enum(["running", "succeeded", "waiting", "conflict", "permanent_error", "transient_error", "interrupted"]),
  started_at: z.iso.datetime({ offset: true }), finished_at: z.iso.datetime({ offset: true }).nullable(), error_code: z.string().max(100).nullable() });
export const attemptPage = z.object({ items: z.array(applicationAttempt).max(25), next_before: z.number().int().positive().nullable() });
export type ApplicationRef = z.infer<typeof applicationRef>;
export type ApplicationPage = z.infer<typeof applicationPage>;
export type AttemptPage = z.infer<typeof attemptPage>;


const cursor = z.string().regex(/^[1-9]\d{0,9}$/).transform(Number).pipe(z.number().int().max(2147483647)).optional();
export const deliveryHistoryQuery = z.object({ before: cursor }).strict();
export const pullHistoryQuery = z.object({ before_claim: cursor }).strict();
export const deliveryAttempt = z.object({
  ordinal: z.number().int().positive(), retry_cycle: z.number().int().positive(), attempt_number: z.number().int().positive(), status_check: z.boolean(),
  outcome: z.string().max(40), started_at: z.iso.datetime({ offset: true }), finished_at: z.iso.datetime({ offset: true }).nullable(), error_code: z.string().max(100).nullable(),
});
export const deliveryAttemptPage = z.object({ items: z.array(deliveryAttempt).max(25), next_before: z.number().int().positive().nullable() });
export const pullAttempt = z.object({
  claim_number: z.number().int().positive(), kind: z.enum(["read", "acknowledge"]), outcome: z.string().max(40),
  started_at: z.iso.datetime({ offset: true }), finished_at: z.iso.datetime({ offset: true }).nullable(), error_code: z.string().max(100).nullable(),
});
export const pullAttemptPage = z.object({ items: z.array(pullAttempt).max(25), next_before: z.number().int().positive().nullable() });
export type DeliveryAttemptPage = z.infer<typeof deliveryAttemptPage>;
export type PullAttemptPage = z.infer<typeof pullAttemptPage>;
