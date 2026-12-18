import assert from "node:assert/strict";
import { test } from "node:test";
import { legacyCategoryCode, withWeight } from "../src/domain/weight";
import { allEventDetailResponseSchema } from "../src/infrastructure/validation/event_detail/allEventDetail";
import createEventDetailRepository from "../src/infrastructure/repositories/eventDetailRepository";
import { persistenceFixture } from "./helpers/persistence";

test("legacy event details become weight selections without depending on category UUIDs", () => {
    for (const [name, code] of [["Tanding", "tanding"], ["Tanding Pemasalan", "tanding"], ["Tunggal Bersenjata", "tunggal"], ["Jurus Baku Berpasangan", "jurus_baku"], ["Regu", "regu"], ["Solo Kreatif", "solo_kreatif"], ["Ganda Pemasalan", "ganda"]]) {
        const row = { id: "weight-uuid", kategori_id: "custom-category-id", kategori: name };
        assert.deepEqual(withWeight(row).weight, { id: row.id, category_info: { id: row.kategori_id, name, code } });
    }
    assert.equal(legacyCategoryCode("Unknown Category"), null);
});

test("weight aliases expose category metadata using existing event_detail storage", async t => {
    const row = { id: "weight-id", kategori_id: "random-id", kategori: "Ganda", golongan: "Adult", gender: "Male", kelas: null };
    const fixture = persistenceFixture([[row]]);
    t.after(() => fixture.db.destroy());
    const result = await createEventDetailRepository(fixture.dependencies).all();
    assert.equal(allEventDetailResponseSchema.safeParse(result[0]).success, true);
    assert.equal(result[0].id, row.id);
    assert.equal(result[0].weight.category_info.code, "ganda");
    assert.ok(fixture.queries[0].sql.includes("event_detail"));
    assert.ok(fixture.queries[0].sql.includes("`kategori`.`id` as `kategori_id`"));
    assert.equal(fixture.queries[0].sql.includes("`kategori`.`code`"), false);
});

test("weight list preserves pagination totals, timer properties, and legacy display fields", async t => {
    const row = { id: "weight-id", kategori_id: "category-id", kategori: "Tanding", golongan: "Adult", gender: "Male", athlete_count: 4, min: 2, sec: 0, max_babak: 3 };
    const fixture = persistenceFixture([[{ total: "1" }], [row]]);
    t.after(() => fixture.db.destroy());
    const result = await createEventDetailRepository(fixture.dependencies).list({ limit: 10, offset: 0, columns: [], search: { column: "", value: "" } });
    assert.equal(result.total, 1);
    assert.equal(result.list[0].weight.id, row.id);
    assert.equal(result.list[0].weight.category_info.code, "tanding");
    assert.equal(result.list[0].min, 2);
    assert.equal(result.list[0].athlete_count, 4);
});
