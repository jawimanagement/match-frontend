import type {
  ContingentModel,
  MatchScheduleModel,
  ParticipantTeamModel,
  WeightVerificationModel,
  WinnerModel,
} from "@musthida/scoring-entities";
import { hasDuplicateCorners } from "../../domain/scheduling";
import { ApiError } from "../../domain/v2/contracts";

type MatchRelationships = Pick<
  MatchScheduleModel,
  | "id"
  | "events_id"
  | "weight_id"
  | "red_corner"
  | "blue_corner"
  | "winner"
  | "next_match_schedule_id"
>;
type TeamRelationships = Pick<
  ParticipantTeamModel,
  "events_id" | "contingent_id"
>;
type TeamOwnership = Pick<
  ParticipantTeamModel,
  "weight_id" | "events_id" | "contingent_id"
>;
type TeamWeight = Pick<
  WeightVerificationModel,
  "participant_team_id" | "weight_id"
>;
type WinnerRelationships = Pick<
  WinnerModel,
  keyof TeamWeight | "events_id" | "contingent_id"
>;

export interface RelationshipReader {
  /** Look up only the team fields used by relationship rules. */
  readTeams(ids: string[]): Promise<TeamOwnership[]>;
  /** Look up the event that owns the contingent. */
  readContingent(
    id: string,
  ): Promise<Pick<ContingentModel, "events_id"> | undefined>;
}

/** Check corner assignments, progression and ownership before saving a match. */
export async function validateMatchRelationships(
  match: MatchRelationships,
  reader: Pick<RelationshipReader, "readTeams">,
): Promise<void> {
  const { red_corner, blue_corner, winner } = match;
  if (hasDuplicateCorners(red_corner, blue_corner)) {
    throw new ApiError(
      400,
      "SAME_CORNER",
      "Red and blue corners must be different",
    );
  }
  if (match.next_match_schedule_id === match.id) {
    throw new ApiError(
      400,
      "SELF_REFERENCE",
      "A match cannot advance to itself",
    );
  }
  if (winner && winner !== red_corner && winner !== blue_corner) {
    throw new ApiError(
      400,
      "INVALID_WINNER",
      "Winner must be one of the match corners",
    );
  }

  const corners = [red_corner, blue_corner].filter(
    (id): id is string => id !== null,
  );
  const teams = await reader.readTeams(corners);
  if (
    teams.some(
      (team) =>
        team.weight_id !== match.weight_id ||
        team.events_id !== match.events_id,
    )
  ) {
    throw new ApiError(
      409,
      "TEAM_MISMATCH",
      "Match teams must belong to this event and weight",
    );
  }
}

/** Ensure a team and its contingent belong to the same event. */
export async function validateParticipantTeamRelationships(
  team: TeamRelationships,
  reader: Pick<RelationshipReader, "readContingent">,
): Promise<void> {
  const contingent = await reader.readContingent(team.contingent_id);
  if (contingent && contingent.events_id !== team.events_id) {
    throw new ApiError(
      409,
      "EVENT_MISMATCH",
      "Contingent belongs to another event",
    );
  }
}

/** Verify the team's weight and return it for any additional ownership checks. */
export async function validateTeamWeight(
  record: TeamWeight,
  reader: Pick<RelationshipReader, "readTeams">,
): Promise<TeamOwnership | undefined> {
  const [team] = await reader.readTeams([record.participant_team_id]);
  if (team && team.weight_id !== record.weight_id) {
    throw new ApiError(
      409,
      "WEIGHT_MISMATCH",
      "Team belongs to another weight",
    );
  }
  return team;
}

/** Apply the shared weight check and verify the winner's event and contingent. */
export async function validateWinnerRelationships(
  winner: WinnerRelationships,
  reader: Pick<RelationshipReader, "readTeams">,
): Promise<void> {
  const team = await validateTeamWeight(winner, reader);
  if (
    team &&
    (team.events_id !== winner.events_id ||
      team.contingent_id !== winner.contingent_id)
  ) {
    throw new ApiError(
      409,
      "TEAM_MISMATCH",
      "Winner references another event or contingent",
    );
  }
}
