import type { Corner, DrawBracket } from "@/application/v2/contracts";

type Match = DrawBracket["matches"][number];
export type BracketLayoutMode = "one-sided" | "two-sided";
type Side = "left" | "right";
type Point = { x: number; y: number };
type Entrant = { match: Match; corner: Corner; teamId: string | null };
type Tree = { rows: number; middle: number; depth: number } & (
  | { entrant: Entrant }
  | { match: Match; blue: Tree; red: Tree }
);

const padding = 20;
const roundGap = 104;
const firstGap = 52;
export const bracketSlotWidth = 300;

/** Build the corner-ordered tree from the saved feeder references. */
function buildTree(matches: readonly Match[]) {
  const feeders = new Map<string, Partial<Record<Corner, Match>>>();
  const finals = matches.filter((match) => !match.next_match_schedule_id);
  for (const match of matches) {
    if (!match.next_match_schedule_id || !match.next_corner) continue;
    const target = feeders.get(match.next_match_schedule_id) ?? {};
    target[match.next_corner] = match;
    feeders.set(match.next_match_schedule_id, target);
  }
  const visited = new Set<string>();

  /** Measure each subtree so uneven branches can align at the final. */
  function measure(match: Match): Tree | undefined {
    if (visited.has(match.id)) return undefined;
    visited.add(match.id);
    const inputs = feeders.get(match.id);
    const corner = (side: Corner): Tree | undefined => {
      const feeder = inputs?.[side];
      return feeder
        ? measure(feeder)
        : {
            entrant: { match, corner: side, teamId: match[`${side}_corner`] },
            rows: 1,
            middle: 0,
            depth: -1,
          };
    };
    const blue = corner("blue");
    const red = corner("red");
    if (!blue || !red) return undefined;
    return {
      match,
      blue,
      red,
      rows: blue.rows + red.rows,
      middle: (blue.middle + blue.rows + red.middle) / 2,
      depth: Math.max(blue.depth, red.depth) + 1,
    };
  }

  const tree = finals.length === 1 ? measure(finals[0]) : undefined;
  return visited.size === matches.length && tree && "match" in tree
    ? tree
    : undefined;
}

/** Position team boxes, match labels and orthogonal lines for either bracket layout. */
export function layoutDrawBracket(
  matches: readonly Match[],
  mode: BracketLayoutMode,
  slotWidth = bracketSlotWidth,
  rowGap = 84,
) {
  const root = buildTree(matches);
  if (!root) return undefined;

  const mirrored = mode === "two-sided";
  const finalX = padding + slotWidth + firstGap + root.depth * roundGap;
  const width = mirrored ? finalX * 2 : finalX + roundGap + padding;
  const entrants: (Entrant & Point)[] = [];
  const labels: { match: Match; x: number; y: number; below: boolean; depth: number }[] = [];
  const wires: { path: string; from: Point; to: Point; advanced: boolean }[] = [];

  /** Draw one corner's input to the junction and mark the winning branch. */
  function connect(input: Point, junction: Point, advanced = false) {
    wires.push({
      path: `M ${input.x} ${input.y} H ${junction.x} V ${junction.y}`,
      from: input,
      to: junction,
      advanced,
    });
  }

  /** Lay out a subtree in corner order with one horizontal track per original slot. */
  function place(
    tree: Tree,
    top: number,
    depth: number,
    side: Side,
    nextX: number,
  ): Point {
    const y = top + tree.middle * rowGap;
    if ("entrant" in tree) {
      const x = side === "left" ? padding : width - padding - slotWidth;
      entrants.push({ ...tree.entrant, x, y });
      return { x: side === "left" ? x + slotWidth : x, y };
    }
    const x = finalX + (side === "left" ? -1 : 1) * depth * roundGap;
    const junction = { x, y };
    const blue = place(tree.blue, top, depth + 1, side, x);
    const red = place(
      tree.red,
      top + tree.blue.rows * rowGap,
      depth + 1,
      side,
      x,
    );
    const { winner, blue_corner, red_corner } = tree.match;
    connect(blue, junction, !!winner && winner === blue_corner);
    connect(red, junction, !!winner && winner === red_corner);
    labels.push({ match: tree.match, x: (x + nextX) / 2, y, below: false, depth });
    return junction;
  }

  const top = 40;
  let bottom: number;
  if (mirrored) {
    const y = top + Math.max(root.blue.middle, root.red.middle) * rowGap;
    const final = { x: finalX, y };
    const blue = place(
      root.blue,
      y - root.blue.middle * rowGap,
      1,
      "left",
      finalX,
    );
    const red = place(
      root.red,
      y - root.red.middle * rowGap,
      1,
      "right",
      finalX,
    );
    connect(
      blue,
      final,
      !!root.match.winner && root.match.winner === root.match.blue_corner,
    );
    connect(
      red,
      final,
      !!root.match.winner && root.match.winner === root.match.red_corner,
    );
    connect({ x: finalX - 32, y }, { x: finalX + 32, y }, true);
    labels.push({ match: root.match, x: finalX, y, below: true, depth: 0 });
    bottom =
      y +
      Math.max(
        root.blue.rows - 1 - root.blue.middle,
        root.red.rows - 1 - root.red.middle,
      ) *
        rowGap;
  } else {
    const end = width - padding;
    const final = place(root, top, 0, "left", end);
    connect(final, { x: end, y: final.y }, !!root.match.winner);
    bottom = top + (root.rows - 1) * rowGap;
  }

  const numberedLabels = labels.sort((a, b) => b.depth - a.depth)
    .map((label, index) => ({ ...label, number: index + 1 }));
  return { width, height: bottom + top, entrants, labels: numberedLabels, wires };
}
