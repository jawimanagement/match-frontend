import type { DrawCandidate } from "./contracts";
import { buildDrawBracket, previewDrawMatches } from "./draw-bracket";

type Team = Pick<DrawCandidate, "id" | "contingent_id" | "contingent">;

/** Fill earlier groups and balance the last two without creating a singleton. */
export function splitBracketSizes(count: number, limit: number): number[] {
  if (!Number.isSafeInteger(limit) || limit < 2)
    throw new Error("Enter a whole-number team limit of at least 2.");
  if (count < 2 || (limit === 2 && count % 2))
    throw new Error("Change the team limit or selection so each bracket has at least two teams.");
  if (count <= limit) return [count];
  const groups = Math.ceil(count / limit);
  const sizes = Array<number>(groups).fill(limit);
  const tail = count % limit;
  if (tail) {
    sizes[groups - 2] = Math.ceil((limit + tail) / 2);
    sizes[groups - 1] = Math.floor((limit + tail) / 2);
  }
  return sizes;
}

/** Spread the largest contingents first, preferring groups with more free slots. */
function distribute(teams: readonly Team[], sizes: number[]) {
  const contingents = new Map<string, Team[]>();
  for (const team of teams) {
    const contingent = contingents.get(team.contingent_id) ?? [];
    contingent.push(team);
    contingents.set(team.contingent_id, contingent);
  }
  const groups = sizes.map((capacity) => ({ capacity, teams: [] as Team[] }));
  for (const contingent of [...contingents.values()].sort((a, b) => b.length - a.length)) {
    const placements = new Map<typeof groups[number], number>();
    for (const team of contingent) {
      const [group] = groups.filter((item) => item.teams.length < item.capacity).sort((a, b) =>
        (placements.get(a) ?? 0) - (placements.get(b) ?? 0) ||
        (b.capacity - b.teams.length) - (a.capacity - a.teams.length),
      );
      group.teams.push(team);
      placements.set(group, (placements.get(group) ?? 0) + 1);
    }
  }
  return groups.map(({ teams }) => teams);
}

/** Try randomized placements and prefer fewer direct clashes, then later meetings. */
function placeTeams(teams: Team[], random: () => number) {
  const byId = new Map(teams.map((team) => [team.id, team]));
  const ids = teams.map(({ id }) => id);
  const duplicates = new Set(teams.map(({ contingent_id }) => contingent_id)).size < teams.length;
  let result = buildDrawBracket(ids, random);
  let openingClashes: string[] = [];
  let best = Infinity;
  for (let attempt = 0; duplicates && attempt < 192; attempt++) {
    const candidate = attempt ? buildDrawBracket(ids, random) : result;
    const matches = previewDrawMatches(candidate);
    const descendants = new Map<string, Team[]>();
    const clashes: string[] = [];
    let penalty = 0;
    for (const match of matches) {
      const blue = match.blue_corner && byId.get(match.blue_corner);
      const red = match.red_corner && byId.get(match.red_corner);
      if (blue && red && blue.contingent_id === red.contingent_id)
        clashes.push(blue.contingent);
      const incoming = descendants.get(match.id) ?? [];
      for (const team of [blue, red]) if (team) incoming.push(team);
      const counts = new Map<string, number>();
      for (const team of incoming) {
        const count = counts.get(team.contingent_id) ?? 0;
        penalty += count;
        counts.set(team.contingent_id, count + 1);
      }
      if (match.next_match_schedule_id) {
        const target = descendants.get(match.next_match_schedule_id) ?? [];
        target.push(...incoming);
        descendants.set(match.next_match_schedule_id, target);
      }
    }
    const score = clashes.length * 1_000_000 + penalty;
    if (score < best) {
      best = score;
      result = candidate;
      openingClashes = clashes;
    }
  }
  return { result, openingClashes };
}

/** Generate the groups only when the operator has enabled a team limit. */
export function splitDraw(teams: readonly Team[], limit: number, random = Math.random) {
  return distribute(teams, splitBracketSizes(teams.length, limit))
    .map((group) => placeTeams(group, random));
}
