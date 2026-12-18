import assert from "node:assert/strict";
import { test } from "node:test";
import { collectExportRows, csvCell, exportRowLimit } from "../src/application/v2/table-export.ts";
import type { DataTableRequest } from "../src/application/v2/contracts.ts";
import { formatExportValue } from "../src/presentation/v2/export-files.ts";
import { display } from "../src/presentation/v2/resources.ts";

test("export paging preserves the table filters and starts from the first matching row", async () => {
  const rows = Array.from({ length: 205 }, (_, index) => index);
  const params: DataTableRequest = { offset: 50, limit: 25, columns: [{ column: "pool", sortDir: "asc", searchable: false }], search: { column: "", value: "" }, filter: [{ column: "events_id", operator: "=", value: "event" }] };
  const offsets: number[] = [];
  const records = await collectExportRows(async page => {
    assert.deepEqual(page.columns, params.columns);
    assert.deepEqual(page.filter, params.filter);
    offsets.push(page.offset!);
    return { items: rows.slice(page.offset, page.offset! + page.limit!), total: rows.length };
  }, params, new AbortController().signal);
  assert.deepEqual(offsets, [0, 100, 200]);
  assert.deepEqual(records, rows);
  assert.equal(params.offset, 50);
});

test("exports reject oversized results rather than silently truncating them", async () => {
  await assert.rejects(collectExportRows(async () => ({ items: [], total: exportRowLimit + 1 }),
    { limit: 25, offset: 0, columns: [], search: { column: "", value: "" } }, new AbortController().signal), /Narrow the filters/);
});

test("exported cells preserve identifiers, format known fields, and escape spreadsheet formulas", () => {
  assert.equal(formatExportValue("national_id", "001234"), "001234");
  assert.equal(formatExportValue("gender", 2), "Female");
  const timestamp = formatExportValue("updated_at", 0);
  assert.equal(timestamp, display(0, "updated_at"));
  assert.match(String(timestamp), /^\d{2} \w{3} \d{4} \d{2}:\d{2}:\d{2}$/);
  assert.equal(formatExportValue("updated_at", 1794152785838), "08 Nov 2026 22:46:25");
  assert.equal(formatExportValue("weight_info", { name: "Adult class A" }), "Adult class A");
  assert.equal(csvCell('Name, "quoted"'), '"Name, ""quoted"""');
  assert.equal(csvCell(' =1+2'), '"\' =1+2"');
  assert.equal(csvCell(-1), '"-1"');
});
