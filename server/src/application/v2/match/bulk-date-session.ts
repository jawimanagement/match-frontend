import type { AuditContext } from "../../../domain/v2/contracts";
import type { BulkDateSessionBody } from "../../../shared/v2/competition-schemas";

export type BulkDateSession = BulkDateSessionBody;
export type AssignBulkDateSession = (eventId: string, input: BulkDateSession, context: AuditContext) => Promise<{ updated: number }>;
