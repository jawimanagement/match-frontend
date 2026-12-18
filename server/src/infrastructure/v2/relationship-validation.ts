import {
  matchScheduleModelSchema,
  participantTeamModelSchema,
  weightVerificationModelSchema,
  winnerModelSchema,
} from "@musthida/scoring-entities";
import type { Knex } from "knex";
import type { ZodType } from "zod";
import {
  validateMatchRelationships,
  validateParticipantTeamRelationships,
  validateTeamWeight,
  validateWinnerRelationships,
  type RelationshipReader,
} from "../../application/v2/relationships";
import { ApiError } from "../../domain/v2/contracts";

const matchFields = matchScheduleModelSchema
  .pick({
    id: true,
    events_id: true,
    weight_id: true,
    red_corner: true,
    blue_corner: true,
    winner: true,
    next_match_schedule_id: true,
  })
  .extend({
    // Direct repository callers may omit nullable columns on insert.
    red_corner: matchScheduleModelSchema.shape.red_corner.default(null),
    blue_corner: matchScheduleModelSchema.shape.blue_corner.default(null),
    winner: matchScheduleModelSchema.shape.winner.default(null),
    next_match_schedule_id:
      matchScheduleModelSchema.shape.next_match_schedule_id.default(null),
  });
const teamFields = participantTeamModelSchema.pick({
  events_id: true,
  contingent_id: true,
});
const verificationFields = weightVerificationModelSchema.pick({
  participant_team_id: true,
  weight_id: true,
});
const winnerFields = winnerModelSchema.pick({
  participant_team_id: true,
  weight_id: true,
  events_id: true,
  contingent_id: true,
});

/** Parse only the fields a relationship rule needs from the merged write row. */
function parseRelationshipFields<T>(schema: ZodType<T>, row: unknown): T {
  const result = schema.safeParse(row);
  if (!result.success) {
    throw new ApiError(400, "INVALID_DATA", "Invalid relationship fields");
  }
  return result.data;
}

/** Read related rows through the same transaction as the write. */
function createRelationshipReader(trx: Knex.Transaction): RelationshipReader {
  return {
    /** Batch corner lookups and skip the query when both corners are empty. */
    async readTeams(ids) {
      if (ids.length === 0) return [];
      return trx("participant_team")
        .whereIn("id", ids)
        .select("weight_id", "events_id", "contingent_id");
    },
    /** Read only the owning event for contingent validation. */
    async readContingent(id) {
      return trx("contingent").where({ id }).first("events_id");
    },
  };
}

/** Validate a resource's relationship contract before the repository persists it. */
export async function validateWriteRelationships(
  trx: Knex.Transaction,
  table: string,
  row: unknown,
): Promise<void> {
  const reader = createRelationshipReader(trx);
  switch (table) {
    case "match_schedule":
      await validateMatchRelationships(
        parseRelationshipFields(matchFields, row),
        reader,
      );
      break;
    case "participant_team":
      await validateParticipantTeamRelationships(
        parseRelationshipFields(teamFields, row),
        reader,
      );
      break;
    case "weight_verification":
      await validateTeamWeight(
        parseRelationshipFields(verificationFields, row),
        reader,
      );
      break;
    case "winner":
      await validateWinnerRelationships(
        parseRelationshipFields(winnerFields, row),
        reader,
      );
      break;
  }
  // PostgreSQL foreign keys still handle missing references at write time.
}
