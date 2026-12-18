import type { GenerateScheduleRequest, GenerateScheduleResult } from "@musthida/scoring-entities";
import type { AuditContext } from "../../../domain/v2/contracts";

export type GenerateSchedule = (
  eventId: string, input: GenerateScheduleRequest, context: AuditContext, fingerprint?: string,
) => Promise<GenerateScheduleResult & { fingerprint: string }>;
