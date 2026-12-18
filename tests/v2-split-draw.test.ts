import assert from "node:assert/strict";
import { test } from "node:test";
import { splitBracketSizes, splitDraw } from "../src/application/v2/split-draw.ts";

test("split sizes balance the tail without exceeding the chosen limit", () => {
  assert.deepEqual(splitBracketSizes(38, 4), [...Array(8).fill(4), 3, 3]);
  assert.deepEqual(splitBracketSizes(37, 4), [...Array(8).fill(4), 3, 2]);
  assert.deepEqual(splitBracketSizes(100, 6), [...Array(15).fill(6), 5, 5]);
  assert.deepEqual(splitBracketSizes(100, 8), [...Array(11).fill(8), 6, 6]);
  assert.deepEqual(splitBracketSizes(100, 1000), [100]);
  assert.throws(() => splitBracketSizes(5, 2));
});

test("split draws spread repeated contingents and preserve every team", () => {
  const teams = Array.from({ length: 100 }, (_, index) => ({
    id: String(index), contingent_id: String(index % 10), contingent: `Club ${index % 10}`,
  }));
  const groups = splitDraw(teams, 8);
  const placements = groups.map(({ result }) => result.flatMap(({ teams }) =>
    teams.map(({ participant_team_id }) => participant_team_id),
  ));
  assert.equal(new Set(placements.flat()).size, 100);
  assert.equal(placements.flat().length, 100);
  for (const group of placements)
    assert.equal(new Set(group.map(id => teams[Number(id)].contingent_id)).size, group.length);
});

test("split placement avoids a first-match clash and reports unavoidable clashes", () => {
  const teams = ["A", "A", "B", "C", "D"].map((club, index) => ({
    id: String(index), contingent_id: club, contingent: club,
  }));
  let seed = 17;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
  assert.deepEqual(splitDraw(teams, 5, random)[0].openingClashes, []);
  assert.deepEqual(splitDraw(teams.slice(0, 2), 2)[0].openingClashes, ["A"]);
});
