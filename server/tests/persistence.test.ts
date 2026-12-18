import assert from "node:assert/strict";
import { test } from "node:test";
import createAuthRepository from "../src/infrastructure/repositories/authRepository";
import createLottingRepository from "../src/infrastructure/repositories/lottingRepository";
import createScheduleRepository from "../src/infrastructure/repositories/scheduleRepository";
import { persistenceFixture } from "./helpers/persistence";
import { finalScoreData } from "../src/domain/scoring";

const draw = { groupID: ["athlete-a", "athlete-b"], detail: { kategoriId: "art", golonganId: "group", genderId: "gender", eventId: "event" } };
for (const type of [1, 2] as const) {
  test(`draw type ${type} retains pool numbering, grouping, and audit writes`, async t => {
    const fixture = persistenceFixture([{ pool: 3 }, undefined, { kontingen_id: "contingent-a" }, undefined, undefined, { kontingen_id: "contingent-b" }, undefined]);
    t.after(() => fixture.db.destroy());
    const repository = createLottingRepository(fixture.dependencies);
    await (type === 1 ? repository.battle : repository.pool).save({ id: "actor" }, draw);
    assert.deepEqual(fixture.transactions, ["begin", "commit"]);
    assert.equal(fixture.audits.length, 2);
    const rows = fixture.audits.map(audit => audit.value as Record<string, unknown>);
    assert.deepEqual(rows.map(row => row.noundi), [1, 2]);
    assert.deepEqual(rows.map(row => row.pool), [4, 4]);
    assert.deepEqual(rows.map(row => row.undian_type), [type, type]);
    assert.deepEqual(rows.map(row => row.undian_id), ["id-1", "id-1"]);
    assert.deepEqual(rows.map(row => row.created_by), ["actor", "actor"]);
    assert.deepEqual(rows.map(row => row.group_id), draw.groupID);
    assert.ok(fixture.queries[0].bindings.includes(type));
    assert.equal(fixture.responses.length, 0);
  });
}

test("duplicate drawings reject before insertion and roll back the SQL transaction", async t => {
  const fixture = persistenceFixture([undefined, { id: "already-drawn" }]);
  t.after(() => fixture.db.destroy());
  await assert.rejects(createLottingRepository(fixture.dependencies).battle.save({ id: "actor" }, draw), /Athlete already drawed/);
  assert.deepEqual(fixture.transactions, ["begin", "rollback"]);
  assert.equal(fixture.queries.filter(query => query.method === "insert").length, 0);
  assert.deepEqual(fixture.audits, []);
});

test("session persistence keeps its insert and delete transaction boundaries", async t => {
  const fixture = persistenceFixture([undefined, { id: "session" }, undefined]);
  t.after(() => fixture.db.destroy());
  const repository = createAuthRepository(fixture.dependencies);
  await repository.insertSession({ id: "session", token: "token", user_id: "user", created_by: "user" });
  await repository.removeSession("session");
  assert.deepEqual(fixture.transactions, ["begin", "commit", "begin", "commit"]);
  assert.deepEqual(fixture.queries.map(query => query.method), ["insert", "first", "del"]);
  assert.ok(fixture.queries[0].bindings.includes("token"));
});

test("setting a winner initializes scores and advances the correct next-match corner", async t => {
  const fixture = persistenceFixture([
    { id: "match", kategori_id: "combat", golongan_id: "group", gender_id: "gender", kelas_id: "class", event_id: "event", pool: 1, partai: 3, cualification: 1, red_corner: "red", blue_corner: "blue", score: null },
    undefined, { id: "next", red_bye: 3, blue_bye: 4 }, undefined,
  ]);
  t.after(() => fixture.db.destroy());
  await createScheduleRepository(fixture.dependencies).battle.setWinner({ id: "match", corner: 1, winBy: 2 }, { id: "actor" });
  assert.deepEqual(fixture.transactions, ["begin", "commit"]);
  const values = fixture.audits.map(audit => audit.value as Record<string, unknown>);
  assert.equal(values[0].winner, "red");
  assert.equal(values[0].score, JSON.stringify(finalScoreData));
  assert.equal(values[0].win_by, 2);
  assert.equal(values[1].red_corner, "red");
  assert.equal(values[1].updated_by, "actor");
  assert.equal(fixture.responses.length, 0);
});
