import type { DrawBracketTeam } from "@musthida/scoring-entities";
export { previewDrawMatches } from "@/application/v2/draw-bracket";

/** Join the names of the team's registered participants. */
export function drawParticipantNames(team: DrawBracketTeam) {
  return team.participants
    .map(({ name }) => name)
    .join(" / ")
    .toUpperCase();
}

/** Build a readable team label for the table, preview, and saved bracket. */
export function drawTeamLabel(team: DrawBracketTeam) {
  const names = drawParticipantNames(team);
  return names ? `${names} · ${team.contingent}` : team.contingent;
}
