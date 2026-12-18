import type { AuditContext } from "../../domain/v2/contracts";
export interface FailureAudit {
  /** Persist a failed mutation attempt through the configured audit adapter. */
  failure(
    table: string,
    id: string,
    operation: "create" | "update" | "delete",
    data: unknown,
    context: AuditContext,
    message: string,
  ): Promise<void>;
}
