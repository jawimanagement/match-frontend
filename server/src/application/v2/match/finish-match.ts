import type { FinishMatchRequest, MatchScheduleModel } from "@musthida/scoring-entities";
import type { AuditContext } from "../../../domain/v2/contracts";

export type FinishMatchResult = Pick<MatchScheduleModel,
  "id" | "status" | "winner" | "next_match_schedule_id" | "next_corner">;

export type FinishMatch = (input: FinishMatchRequest, context: AuditContext) => Promise<FinishMatchResult>;
