import assert from "node:assert/strict";
import { test } from "node:test";
import { findMostDominatedValue, numberToRoman } from "../src/domain/scoring.ts";
import { generateSchedule, generateBracketData } from "../src/domain/tournament.ts";

const votes = (...values: (number | null)[]) => values.map(value => ({ value }));
test("judge decisions preserve abstentions, ties, zero, and majority", () => {
  assert.equal(findMostDominatedValue([]), null);
  assert.equal(findMostDominatedValue(votes(null, null, null)), null);
  assert.equal(findMostDominatedValue(votes(1, 2, null)), null);
  assert.equal(findMostDominatedValue(votes(0, 0, 1)), 0);
  assert.equal(findMostDominatedValue(votes(1, 2, 2)), 2);
  assert.equal(findMostDominatedValue(votes(1, null, null)), 1);
  assert.deepEqual([0, 1, 2, 3, 4].map(numberToRoman), ["", "I", "II", "III", ""]);
});

test("schedule preserves participant order, byes, and winner references", () => {
  assert.deepEqual(generateSchedule([]), []);
  assert.deepEqual(generateSchedule(["a"]), []);
  assert.deepEqual(generateSchedule(["a", "b", "c"]), [
    { matchNumber: 1, player1: "a", player2: "b", scheduleLevel: 1, partaiReference: [null, null] },
    { matchNumber: 2, player1: "c", player2: null, scheduleLevel: 1, partaiReference: [null, null] },
    { matchNumber: 3, player1: 1, player2: 2, scheduleLevel: 2, partaiReference: [1, 2] },
  ]);
});

for (const size of [2, 3, 4, 5, 8, 17, 32]) {
  test(`bracket with ${size} athletes preserves seeding and progression`, () => {
    const teams = Array.from({ length: size }, (_, index) => ({ peserta_id: String(index + 1), athletes: `Athlete ${index + 1}`, contingent: "Team" }));
    const original = structuredClone(teams);
    const matches = generateBracketData(teams);
    const bracketSize = 2 ** Math.ceil(Math.log2(size));
    assert.equal(matches.length, bracketSize - 1);
    assert.equal(matches[0].participants[0].id, "1");
    assert.equal(matches[0].participants[1]?.id ?? null, size === bracketSize ? String(size) : null);
    assert.deepEqual(matches.flatMap(match => match.participants.map(player => player.id)).sort(), teams.map(team => team.peserta_id).sort());
    for (const match of matches.slice(0, -1)) assert.ok(matches.some(next => next.id === match.nextMatchId));
    assert.equal(matches.at(-1)?.nextMatchId, null);
    assert.deepEqual(teams, original);
  });
}
test("bracket rejects fewer than two athletes", () => {
  assert.throws(() => generateBracketData([]), /At least 2 teams/);
  assert.throws(() => generateBracketData([{ peserta_id: "1", athletes: "A", contingent: "T" }]), /At least 2 teams/);
});
