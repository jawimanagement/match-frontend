import assert from "node:assert/strict";
import { test } from "node:test";
import { saveDrawGroupRequestSchema } from "@musthida/scoring-entities";
import { buildDrawBracket } from "../src/application/v2/draw-bracket.ts";
import { layoutDrawBracket } from "../src/presentation/v2/draw-bracket-layout.ts";
import { previewDrawMatches } from "../src/presentation/v2/draw-display.ts";
import { createBracketPdf } from "../src/presentation/v2/draw-bracket-pdf.ts";
import type { DrawBracket } from "../src/application/v2/contracts.ts";

test("a knockout preview sends each selected team once with a complete feeder graph", () => {
  for (const count of [2, 3, 5, 7, 8, 9, 129, 256]) {
    const ids = Array.from({ length: count }, (_, index) => String(index).padStart(26, "0"));
    const result = buildDrawBracket(ids, () => 0.75);
    const size = 2 ** Math.ceil(Math.log2(count));
    const teams = result.flatMap((match) => match.teams);
    assert.equal(result.length, size - 1);
    assert.deepEqual(teams.map(({ participant_team_id }) => participant_team_id).sort(), ids);
    assert.deepEqual(teams.map(({ draw_number }) => draw_number), ids.map((_, index) => index));
    assert.equal(result.filter((match) => match.teams.length === 1).length, size - count);
    assert.ok(result.slice(0, size / 2).every((match) => match.teams.length > 0));
    for (const match of result.slice(size / 2)) {
      const feeders = result.filter((entry) => entry.next_bracket_number === match.bracket_number);
      assert.deepEqual(feeders.map(({ next_corner }) => next_corner), ["blue", "red"]);
    }
    assert.equal(result.at(-1)?.next_bracket_number, null);
    assert.ok(saveDrawGroupRequestSchema.safeParse({ event_id: ids[0], result }).success);
  }
});

test("both bracket layouts use the saved feeder order and display each team once after collapsing byes", () => {
  const ids = ["A", "B", "C", "D", "E", "F", "G"];
  const matches = previewDrawMatches(buildDrawBracket(ids, () => 0.75)).reverse();
  const oneSide = layoutDrawBracket(matches, "one-sided")!;
  const twoSides = layoutDrawBracket(matches, "two-sided")!;
  const teams = (layout: typeof oneSide) => layout.entrants.flatMap(({ teamId }) => teamId ?? []).sort();
  for (const layout of [oneSide, twoSides]) {
    assert.deepEqual(teams(layout), ids);
    assert.equal(layout.entrants.filter(({ teamId }) => !teamId).length, 0);
    assert.equal(layout.labels.length, 6);
  }
  assert.equal(new Set(oneSide.entrants.map(({ x }) => x)).size, 1);
  const leftEdge = twoSides.entrants[0].x;
  assert.deepEqual(twoSides.entrants.filter(({ x }) => x === leftEdge).map(({ match }) => match.bracket_number), [5, 2, 2]);
  assert.deepEqual(twoSides.entrants.filter(({ x }) => x !== leftEdge).map(({ match }) => match.bracket_number), [3, 3, 4, 4]);
  assert.equal(twoSides.labels.find(({ match }) => match.bracket_number === 7)?.x, twoSides.width / 2);
  assert.equal(twoSides.labels.find(({ match }) => match.bracket_number === 7)?.below, true);
  assert.ok(twoSides.height < oneSide.height);
});

test("five teams preview four matches and feed both paired byes into the same semifinal", () => {
  const matches = previewDrawMatches(buildDrawBracket(["A", "B", "C", "D", "E"], () => 0.75));
  assert.deepEqual(matches.map(({ bracket_number }) => bracket_number), [2, 5, 6, 7]);
  for (const mode of ["one-sided", "two-sided"] as const) {
    const layout = layoutDrawBracket(matches, mode)!;
    assert.deepEqual(layout.labels.map(({ match, number }) => [match.bracket_number, number]), [[2, 1], [5, 2], [6, 3], [7, 4]]);
  }
  const [, left, right] = matches;
  assert.equal(left.red_corner, null);
  assert.ok(left.blue_corner);
  assert.ok(right.blue_corner && right.red_corner);
});

test("a single match can mirror its blue and red entrants into a centered final", () => {
  const matches = previewDrawMatches(buildDrawBracket(["A", "B"], () => 0.75));
  const layout = layoutDrawBracket(matches, "two-sided")!;
  const [blue, red] = layout.entrants;
  assert.equal(blue.corner, "blue");
  assert.equal(red.corner, "red");
  assert.ok(blue.x < layout.width / 2 && red.x > layout.width / 2);
  assert.equal(blue.y, red.y);
});

test("bracket PDFs use one page per group and grow beyond A4 when needed", () => {
  for (const count of [2, 256]) {
    const teams = Array.from({ length: count }, (_, index) => ({
      id: String(index + 1),
      contingent: `Contingent ${index + 1}`,
      participants: [{ id: `athlete-${index}`, name: `Athlete ${index + 1}`, valid: true }],
    }));
    const bracket: DrawBracket = {
      id: "sample", event_id: "event", weight_id: "weight", category: "Tanding",
      pool: 1, athletes_count: count, team_count: count, match_count: count - 1, scheduled_match_count: 0, drawed: 0, teams,
      matches: previewDrawMatches(buildDrawBracket(teams.map(({ id }) => id), () => 0.75)),
    };
    for (const mode of ["one-sided", "two-sided"] as const) {
      const pdf = createBracketPdf(bracket, mode);
      assert.equal(pdf.getNumberOfPages(), 1);
      const { width, height } = pdf.internal.pageSize;
      assert.ok(Math.min(width, height) >= 595);
      assert.ok(Math.max(width, height) >= 841);
      assert.equal(Math.max(width, height) > 842, count === 256);
    }
  }
});
