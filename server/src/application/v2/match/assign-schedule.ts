import type { MatchScheduleSession } from "@musthida/scoring-entities";
import { ApiError, type AuditContext } from "../../../domain/v2/contracts";

export interface ScheduleAssignment {
  date: string;
  session: MatchScheduleSession;
  arena: number;
  schedule_number: number;
}

export interface ScheduleAssignmentPort {
  /** Assign and audit the scheduling fields while locking the match row. */
  assign(id: string, input: ScheduleAssignment, context: AuditContext): Promise<ScheduleAssignment & { id: string }>;
}

/** Check that scheduling remains editable before the match starts. */
export function assertMatchCanBeScheduled(status: string): void {
  if (status !== "pending") {
    throw new ApiError(409, "MATCH_NOT_PENDING", "Only pending matches can be scheduled");
  }
}

export class AssignSchedule {
  /** Inject the persistence port for this workflow. */
  constructor(private readonly port: ScheduleAssignmentPort) {}

  /** Assign the date, session, arena, and running number together. */
  execute(id: string, input: ScheduleAssignment, context: AuditContext) {
    return this.port.assign(id, input, context);
  }
}
