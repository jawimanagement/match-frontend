import assert from "node:assert/strict";
import { test } from "node:test";
import ExcelJS from "exceljs";
import { readWorkbookRows } from "../src/infrastructure/imports/workbook";

test("workbook import keeps first-sheet rows, skips headers, and retains sparse cell positions", async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Athletes");
  sheet.addRow(["Contingent", "Name", "Gender", "Category"]);
  sheet.addRow(["Team A", "Athlete A", "Male", "Tanding"]);
  sheet.addRow(["Team B", null, "Female", "Tunggal"]);
  workbook.addWorksheet("Ignored").addRow(["other sheet"]);
  const content = Buffer.from(await workbook.xlsx.writeBuffer()).toString("base64");
  const rows = await readWorkbookRows(content);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], ["Team A", "Athlete A", "Male", "Tanding"]);
  assert.equal(rows[1][0], "Team B");
  assert.equal(rows[1][2], "Female");
  assert.equal(rows[1].length, 4);
});
