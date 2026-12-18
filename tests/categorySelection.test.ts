import assert from "node:assert/strict";
import { test } from "node:test";
import { categoryCodeTypes } from "@musthida/scoring-entities";
import { jurusComponent, resolveCategorySelection, scoringComponent } from "../src/domain/categorySelection.ts";
import { KategoriObject } from "../src/domain/kategori.ts";

for (const code of categoryCodeTypes.options) {
    test(`category ${code} selects a component independently of IDs`, () => {
        const source = { weight: { id: "any-weight-id", category_info: { id: "new-category-id", code } } };
        assert.equal(scoringComponent(source), code === "tanding" ? "tanding" : "seni");
        assert.equal(resolveCategorySelection(source).categoryID, "new-category-id");
        assert.equal(resolveCategorySelection(source).categoryCode, code);
        assert.equal(jurusComponent(source), code === "tanding" ? null : ["ganda", "solo_kreatif"].includes(code) ? "gandaSolo" : "tunggalRegu");
    });
}

test("nested websocket weights and direct weight records resolve consistently", () => {
    const weight = { category_info: { id: "new-id", code: "regu" } };
    for (const source of [{ weight }, { weight_info: weight }, { data: { weight } }, { data: { weight_info: weight } }, weight]) {
        assert.deepEqual(resolveCategorySelection(source), { categoryID: "new-id", categoryCode: "regu" });
    }
});

test("explicit category codes override legacy UUIDs without treating unknown codes as combat", () => {
    assert.equal(scoringComponent({ categoryID: KategoriObject.tanding, weight: { category_info: { code: "ganda" } } }), "seni");
    assert.equal(scoringComponent({ categoryID: KategoriObject.tanding, weight: { category_info: { code: "unsupported" } } }), null);
    assert.equal(scoringComponent({ categoryID: "unknown-uuid" }), null);
    assert.equal(scoringComponent(null), null);
    assert.equal(scoringComponent({}), null);
});

test("legacy scoring frames remain compatible and category switches clear stale codes", () => {
    assert.equal(scoringComponent(KategoriObject.tanding), "tanding");
    assert.equal(scoringComponent(KategoriObject.bakuBerpasangan), "seni");
    const previous = { categoryID: "custom-id", categoryCode: "regu" as const };
    assert.deepEqual(resolveCategorySelection({ trigger: "corner" }, previous), previous);
    assert.deepEqual(resolveCategorySelection({ categoryID: "custom-id" }, previous), previous);
    assert.deepEqual(resolveCategorySelection({ categoryID: "different-id" }, previous), { categoryID: "different-id", categoryCode: null });
    assert.deepEqual(resolveCategorySelection({ weight: { category_info: { code: "ganda" } } }, previous), { categoryID: null, categoryCode: "ganda" });
});


test("canonical English category info takes precedence and legacy scoring payloads still resolve", () => {
    assert.deepEqual(resolveCategorySelection({ weight: { category_info: { id: "english-id", code: "ganda" }, kategori_info: { id: "old-id", code: "tanding" } } }), { categoryID: "english-id", categoryCode: "ganda" });
    assert.deepEqual(resolveCategorySelection({ weight: { kategori_info: { id: "legacy-id", code: "regu" } } }), { categoryID: "legacy-id", categoryCode: "regu" });
    assert.equal(scoringComponent({ kategoriID: KategoriObject.tanding }), "tanding");
    assert.equal(resolveCategorySelection({ kategoriID: "saved-legacy-id", categoryCode: "tunggal" }).categoryID, "saved-legacy-id");
});
