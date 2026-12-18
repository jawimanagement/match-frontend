import ExcelJS from "exceljs";
export async function readWorkbookRows(content: string): Promise<unknown[][]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(
    Buffer.from(content, "base64") as unknown as ExcelJS.Buffer,
  );
  const rows: unknown[][] = [];
  workbook.worksheets[0].eachRow((row, number) => {
    if (number > 1 && Array.isArray(row.values)) rows.push(row.values.slice(1));
  });
  return rows;
}
