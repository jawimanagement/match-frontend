import { csvCell, type ExportCell } from "@/application/v2/table-export";
import { display } from "./resources";

export type ExportFormat = "xlsx" | "csv" | "pdf";
export interface ExportColumn<T> {
  key: keyof T;
  title: string;
  format?: (value: T[keyof T], row: T) => ExportCell;
}

/** Convert domain values to portable cells. Callers may override any column. */
export function formatExportValue(field: string, value: unknown): ExportCell {
  if (value == null || value === "") return "";
  if (field === "gender") return display(value, field);
  if (
    field.endsWith("_at") &&
    (typeof value === "number" || typeof value === "string")
  ) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return display(value, field);
  }
  if (
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "string"
  )
    return value;
  return display(value, field);
}

/** Download a generated file from a local object URL. */
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Allow browsers to take ownership of the object URL before revoking it.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Create a spreadsheet, CSV, or printable PDF in the browser. */
export async function exportTable<T>(
  format: ExportFormat,
  filename: string,
  title: string,
  columns: ExportColumn<T>[],
  records: T[],
  signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  const headers = columns.map((column) => column.title);
  const cells = records.map((row) =>
    columns.map((column) =>
      column.format
        ? column.format(row[column.key], row)
        : formatExportValue(String(column.key), row[column.key]),
    ),
  );
  if (format === "csv") {
    const csv = [headers, ...cells]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");
    download(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
      filename + ".csv",
    );
    return;
  }
  if (format === "xlsx") {
    const { default: ExcelJS } = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Records", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    sheet.addRow(headers).font = { bold: true };
    headers.forEach((header, index) => {
      sheet.getColumn(index + 1).width = Math.max(16, header.length + 4);
    });
    sheet.addRows(cells);
    const buffer = await workbook.xlsx.writeBuffer();
    signal?.throwIfAborted();
    download(
      new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      filename + ".xlsx",
    );
    return;
  }
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  signal?.throwIfAborted();
  const pdf = new jsPDF({ orientation: "landscape" });
  pdf.setFontSize(15);
  pdf.text(title, 14, 13);
  autoTable(pdf, {
    startY: 18,
    head: [headers],
    body: cells.map((row) => row.map(String)),
    styles: { fontSize: 8, overflow: "linebreak" },
    headStyles: { fillColor: [36, 71, 121] },
    horizontalPageBreak: true,
    rowPageBreak: "avoid",
  });
  pdf.save(filename + ".pdf");
}
