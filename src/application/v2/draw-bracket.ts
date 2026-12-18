import type { Corner, DrawBracket, DrawGroupInput } from "./contracts";

export const maxDrawTeams = 256;
export const drawCorners = ["blue", "red"] as const;
type Match = DrawBracket["matches"][number];

type BracketEntry = DrawGroupInput["result"][number];

/** Shuffle team IDs and place them in a balanced single-elimination bracket. */
export function buildDrawBracket(teamIds: readonly string[], random = Math.random): BracketEntry[] {
  if (teamIds.length < 2 || teamIds.length > maxDrawTeams || new Set(teamIds).size !== teamIds.length)
    throw new Error(`Select between 2 and ${maxDrawTeams} distinct teams.`);

  const shuffled = [...teamIds];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }

  // Mirrored seed positions keep every empty slot opposite an occupied one.
  let slots = [1, 2];
  while (slots.length < shuffled.length) {
    const nextSize = slots.length * 2;
    slots = slots.flatMap((seed) => [seed, nextSize + 1 - seed]);
  }

  const matches: BracketEntry[] = [];
  let drawNumber = 0;
  for (let roundSize = slots.length / 2; roundSize >= 1; roundSize /= 2) {
    const firstRound = matches.length === 0;
    const nextRound = matches.length + roundSize + 1;
    for (let index = 0; index < roundSize; index++) {
      matches.push({
        bracket_number: matches.length + 1,
        teams: firstRound ? drawCorners.flatMap((corner, offset) => {
          const teamId = shuffled[slots[index * 2 + offset] - 1];
          return teamId ? [{ participant_team_id: teamId, draw_number: drawNumber++, corner }] : [];
        }) : [],
        next_bracket_number: roundSize === 1 ? null : nextRound + Math.floor(index / 2),
        next_corner: roundSize === 1 ? null : drawCorners[index % 2],
      });
    }
  }
  return matches;
}

/** Convert the preview payload into the same matches rendered by the saved view. */
export function previewDrawMatches(entries: DrawGroupInput["result"]): Match[] {
  const matches: Match[] = entries.map((entry) => {
    const team = (corner: Corner) =>
      entry.teams.find((slot) => slot.corner === corner)?.participant_team_id ??
      null;
    return {
      id: String(entry.bracket_number),
      bracket_number: entry.bracket_number,
      schedule_number: null,
      qualification: "",
      red_corner: team("red"),
      blue_corner: team("blue"),
      next_match_schedule_id:
        entry.next_bracket_number === null
          ? null
          : String(entry.next_bracket_number),
      next_corner: entry.next_corner,
      winner: null,
      status: "pending",
    };
  });
  const byId = new Map(matches.map((match) => [match.id, match]));
  const feeders = new Map<string, Match[]>();
  for (const match of matches) {
    const target = match.next_match_schedule_id;
    if (target) feeders.set(target, [...(feeders.get(target) ?? []), match]);
  }
  const visited = new Set<string>();
  const collapsed = new Set<string>();

  /** Resolve the feeders before deciding whether a match has an opponent. */
  function advanceBye(match: Match) {
    if (visited.has(match.id)) return;
    visited.add(match.id);
    const incoming = feeders.get(match.id) ?? [];
    incoming.forEach(advanceBye);
    if (incoming.some(({ id }) => !collapsed.has(id))) return;
    const { blue_corner: blue, red_corner: red, next_match_schedule_id, next_corner } = match;
    if (Boolean(blue) === Boolean(red) || !next_match_schedule_id || !next_corner) return;
    const target = byId.get(next_match_schedule_id);
    if (!target) return;
    target[`${next_corner}_corner`] = blue ?? red;
    collapsed.add(match.id);
  }

  matches.forEach(advanceBye);
  return matches.filter(({ id }) => !collapsed.has(id));
}
