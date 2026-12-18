import type { BulkScheduleAssignment } from "@musthida/scoring-entities";
import type { AuditContext } from "../../../domain/v2/contracts";

export type BulkAssignSchedule = (
  eventId: string, input: BulkScheduleAssignment, context: AuditContext,
) => Promise<BulkScheduleAssignment>;
