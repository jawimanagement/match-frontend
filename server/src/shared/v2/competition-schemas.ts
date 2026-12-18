import {
  drawModelSchema,
  matchScheduleModelSchema,
  matchScheduleSessionSchema,
  saveDrawGroupRequestSchema,
} from "@musthida/scoring-entities";
export {
  saveDrawGroupRequestSchema as drawGroupBody,
  saveDrawGroupResultSchema as drawGroupResult,
} from "@musthida/scoring-entities";
import z from "zod";

const number = z.number().int().min(0).max(2_147_483_647);
export const workflowId = z.string().length(26);
export const drawBatchBody = saveDrawGroupRequestSchema.omit({ result: true }).extend({
  brackets: z.array(saveDrawGroupRequestSchema.shape.result).min(1).max(128),
}).refine(({ brackets }) =>
  brackets.reduce((total, bracket) => total + bracket.reduce((count, { teams }) => count + teams.length, 0), 0) <= 256,
  "Select at most 256 teams per draw",
);

export const drawWriteSchema = drawModelSchema.omit({
  match_schedule_id: true,
  draw_number: true,
  corner: true,
}).extend({
  events_id: drawModelSchema.shape.events_id.optional(),
  weight_id: drawModelSchema.shape.weight_id.unwrap().optional(),
});

export const matchScheduleWriteSchema = matchScheduleModelSchema.omit({
  bracket_number: true,
  schedule_number: true,
  next_corner: true,
}).extend({
  arena: matchScheduleModelSchema.shape.arena.unwrap().unwrap().default(1),
  date: matchScheduleModelSchema.shape.date.unwrap(),
  session: matchScheduleSessionSchema,
});

export const scheduleAssignmentBody = z.object({
  date: z.iso.date(),
  session: matchScheduleSessionSchema,
  arena: number.min(1),
  schedule_number: number.min(1),
}).strict();


export const bulkDateSessionBody = scheduleAssignmentBody.pick({ date: true, session: true }).extend({
  ids: z.array(workflowId).min(1).max(500),
});
export type BulkDateSessionBody = z.infer<typeof bulkDateSessionBody>;

export const startMatchBody = z.object({
  id: workflowId,
  events_id: workflowId,
  arena: number.min(1),
}).strict();
