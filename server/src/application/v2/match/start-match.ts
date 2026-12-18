import type { AuditContext } from "../../../domain/v2/contracts";

export interface StartMatchInput {
  id: string;
  events_id: string;
  arena: number;
}

export type StartMatch = (input: StartMatchInput, context: AuditContext) =>
  Promise<{ id: string; finished_ids: string[] }>;
