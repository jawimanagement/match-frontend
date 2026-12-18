import { ApiError } from "./contracts";

export type Corner = "red" | "blue";
export interface DrawPlacement {
  participant_team_id: string;
  draw_number: number;
  corner: Corner;
}
export interface BracketEntry {
  bracket_number: number;
  teams: DrawPlacement[];
  next_bracket_number: number | null;
  next_corner: Corner | null;
}
export interface PlannedMatch extends BracketEntry {
  corners: Record<Corner, string | null>;
  qualification: string;
}

export interface PlannedBracket {
  matches: PlannedMatch[];
  byeAdvancements: {
    bracket_number: number;
    participant_team_id: string;
    next_bracket_number: number;
  }[];
}

interface BracketNode {
  match: PlannedMatch;
  feeders: Partial<Record<Corner, BracketNode>>;
}

/** Reject an invalid bracket before any rows are persisted. */
function invalid(message: string): never {
  throw new ApiError(400, "INVALID_BRACKET", message);
}

/** Index unique matches and enforce a single placement per team and draw number. */
function indexBracket(entries: BracketEntry[]): Map<number, BracketNode> {
  const nodes = new Map<number, BracketNode>();
  const teamIds = new Set<string>();
  const drawNumbers = new Set<number>();
  for (const entry of entries) {
    if (nodes.has(entry.bracket_number)) invalid("Bracket numbers must be unique");
    const corners: PlannedMatch["corners"] = { red: null, blue: null };
    for (const team of entry.teams) {
      if (teamIds.has(team.participant_team_id)) invalid("A team can only be drawn once");
      if (drawNumbers.has(team.draw_number)) invalid("Draw numbers must be unique");
      if (corners[team.corner]) invalid("A corner can only have one team");
      teamIds.add(team.participant_team_id);
      drawNumbers.add(team.draw_number);
      corners[team.corner] = team.participant_team_id;
    }
    nodes.set(entry.bracket_number, {
      match: { ...entry, teams: [...entry.teams], corners, qualification: "" },
      feeders: {},
    });
  }
  return nodes;
}

/** Link incoming winners to vacant corners and require one final. */
function connectBracket(nodes: Map<number, BracketNode>): BracketNode {
  const finals: BracketNode[] = [];
  for (const node of nodes.values()) {
    const { next_bracket_number, next_corner } = node.match;
    if (next_bracket_number === null) {
      if (next_corner !== null) invalid("A final has no destination corner");
      finals.push(node);
      continue;
    }
    const target = nodes.get(next_bracket_number);
    if (!target || target === node) invalid("A feeder must reference another bracket in this draw");
    if (next_corner === null) invalid("A feeder must specify its destination corner");
    if (target.feeders[next_corner] || target.match.corners[next_corner]) {
      invalid("A destination corner cannot have both a team and a feeder or multiple feeders");
    }
    target.feeders[next_corner] = node;
  }
  if (finals.length !== 1) invalid("A draw must have exactly one final");
  return finals[0];
}

/** Visit brackets from the final back to their feeders and label each stage. */
function orderBracket(final: BracketNode, total: number): BracketNode[] {
  const labels = ["final", "semifinal", "quarterfinal"];
  const queue = [{ node: final, depth: 0 }];
  const visited = new Set<BracketNode>();
  for (const { node, depth } of queue) {
    if (visited.has(node)) invalid("Bracket progression cannot contain a cycle");
    visited.add(node);
    node.match.qualification = labels[depth] ?? "preliminary";
    for (const corner of ["blue", "red"] as const) {
      const feeder = node.feeders[corner];
      if (feeder) queue.push({ node: feeder, depth: depth + 1 });
    }
  }
  if (visited.size !== total) invalid("Every bracket must lead to the final without a cycle");
  return queue.sort((a, b) => b.depth - a.depth).map(({ node }) => node);
}

/** Move genuine bye placements forward and keep only playable matches. */
export function planBracket(entries: BracketEntry[]): PlannedBracket {
  const nodes = indexBracket(entries);
  const ordered = orderBracket(connectBracket(nodes), nodes.size);
  const byeAdvancements: PlannedBracket["byeAdvancements"] = [];
  for (const { match, feeders } of ordered) {
    const { red, blue } = match.corners;
    const hasRed = red !== null || feeders.red !== undefined;
    const hasBlue = blue !== null || feeders.blue !== undefined;
    if (!hasRed && !hasBlue) invalid("Every bracket needs a team or feeder");
    if (hasRed && hasBlue) continue;

    const winner = red ?? blue;
    if (winner === null) {
      invalid("A bracket with only a pending feeder must feed the next match directly");
    }
    const { next_bracket_number, next_corner } = match;
    if (next_bracket_number === null || next_corner === null)
      invalid("A draw must have at least two teams");
    const target = nodes.get(next_bracket_number)!;
    target.match.corners[next_corner] = winner;
    target.match.teams.push({ ...match.teams[0], corner: next_corner });
    delete target.feeders[next_corner];
    byeAdvancements.push({ bracket_number: match.bracket_number, participant_team_id: winner, next_bracket_number });
    nodes.delete(match.bracket_number);
  }
  const playable = ordered.map(({ match }) => match).filter(({ bracket_number }) => nodes.has(bracket_number));
  const numbers = new Map(playable.map(({ bracket_number }, index) => [bracket_number, index + 1]));
  const collapsed = new Map(byeAdvancements.map(({ bracket_number, next_bracket_number }) => [bracket_number, next_bracket_number]));

  /** Resolve the destination of an advance through any consecutive byes. */
  function destination(number: number) {
    while (collapsed.has(number)) number = collapsed.get(number)!;
    return numbers.get(number)!;
  }

  return {
    matches: playable.map((match, index) => ({
      ...match,
      bracket_number: index + 1,
      next_bracket_number: match.next_bracket_number === null ? null : numbers.get(match.next_bracket_number)!,
    })),
    byeAdvancements: byeAdvancements.map((advance) => ({
      ...advance,
      next_bracket_number: destination(advance.next_bracket_number),
    })),
  };
}
