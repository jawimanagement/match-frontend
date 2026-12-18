import assert from "node:assert/strict";
import { test } from "node:test";
import { assertDistinctCorners, assertRequiredClass, nextMatchCorner, resolveWinner } from "../src/domain/scheduling";
import { finalScoreData } from "../src/domain/scoring";
import { buildScheduleRecord } from "../src/infrastructure/mappers/schedule";
import type { SaveScheduleParams } from "../src/application/contracts/schedule";

export const schedule: SaveScheduleParams = {
  partai: 3, date: "2026-11-05", arena: 1, cualification: 1, eventId: "event", kategoriId: "combat", genderId: "gender", golonganId: "group", sesi: 7, pool: 2, blueCorner: "blue", redCorner: "red",
};

test("winner selection and strict next-match corner comparison are unchanged", () => {
  assert.equal(resolveWinner(0, "red", "blue"), null);
  assert.equal(resolveWinner(1, "red", "blue"), "red");
  assert.equal(resolveWinner(2, "red", "blue"), "blue");
  assert.deepEqual(nextMatchCorner(3, 3, "winner"), { red_corner: "winner" });
  assert.deepEqual(nextMatchCorner(3, "3", "winner"), { blue_corner: "winner" });
  assert.deepEqual(nextMatchCorner(3, 3, null), { red_corner: null });
});

test("combat classes and distinct corners retain their original validation", () => {
  assert.throws(() => assertDistinctCorners("same", "same"), /Blue and Red corner cannot be same/);
  assert.doesNotThrow(() => assertDistinctCorners("red", "blue"));
  assert.throws(() => assertRequiredClass("combat", null, ["combat", "mass-combat"]), /Kelas ID are required/);
  assert.doesNotThrow(() => assertRequiredClass("art", null, ["combat"]));
  assert.doesNotThrow(() => assertRequiredClass("combat", "class", ["combat"]));
});

test("battle and pool record defaults preserve nullable fields and pool-derived session", () => {
  const now = new Date("2026-11-05T00:00:00Z");
  for (const type of [1, 2] as const) {
    const record = buildScheduleRecord(schedule, type, now);
    assert.equal(record.schedule_type, type);
    assert.equal(record.sesi, schedule.pool);
    assert.equal(record.updated_at, now);
    assert.equal(record.kelas_id, null);
    assert.deepEqual([record.red_corner, record.blue_corner, record.red_bye, record.blue_bye, record.id, record.created_by, record.updated_by], [null, null, null, null, null, null, null]);
    assert.equal(record.status, 0);
    assert.equal(record.inc, 0);
    assert.equal(buildScheduleRecord({ ...schedule, id: "existing", kelasId: "class" }, type, now).id, "existing");
  }
});

test("the initial score retains every existing zero-valued field", () => {
  assert.deepEqual(Object.keys(finalScoreData), ["red", "blue", "time", "dev", "penalty", "median", "mean", "bina", "hukum", "peringatan", "jatuh", "tendang", "pukul"]);
  for (const value of Object.values(finalScoreData)) {
    if (typeof value === "number") assert.equal(value, 0);
    else assert.deepEqual(value, { red: 0, blue: 0 });
  }
});
