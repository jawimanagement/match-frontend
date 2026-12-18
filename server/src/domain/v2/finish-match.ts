import type { FinishMatchRequest, MatchScheduleModel } from "@musthida/scoring-entities";
import { ApiError } from "./contracts";

/** Apply the result while preserving corner status, scores and scoring properties. */
export function finishMatchResult(match: MatchScheduleModel, input: FinishMatchRequest) {
  const winner = input.winner === "draw" ? null : input.winner;
  if (winner !== null && winner !== match.blue_corner && winner !== match.red_corner)
    throw new ApiError(400, "INVALID_WINNER", "Select a team assigned to a corner of this match.");

  /** Store a reason only on the winning corner. */
  const winnerStatus = (teamId: string | null) => {
    const status = input.winner === "draw" ? "draw" as const
      : winner === null ? "pending" as const
      : teamId === winner ? "winner" as const : "loser" as const;
    return { status, remarks: status === "winner" ? input.remarks : null };
  };

  return {
    winner,
    status: "finished" as const,
    properties: {
      ...match.properties,
      red: { ...match.properties.red, winner_status: winnerStatus(match.red_corner) },
      blue: { ...match.properties.blue, winner_status: winnerStatus(match.blue_corner) },
    },
  };
}
