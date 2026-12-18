import type { DataTableRequest, Page } from "./contracts";

export const exportRowLimit = 5000;
export type ExportPage<T> = (
  params: DataTableRequest,
  signal: AbortSignal,
) => Promise<Page<T> | { items: T[]; total?: undefined }>;
export type ExportCell = string | number | boolean;

/** Load all matching rows in bounded requests, without changing the visible page. */
export async function collectExportRows<T>(
  load: ExportPage<T>,
  params: DataTableRequest,
  signal: AbortSignal,
): Promise<T[]> {
  const rows: T[] = [];
  const limit = 100;
  for (;;) {
    signal.throwIfAborted();
    const page = await load({ ...params, limit, offset: rows.length }, signal);
    signal.throwIfAborted();
    if (
      (page.total ?? 0) > exportRowLimit ||
      rows.length + page.items.length > exportRowLimit
    ) {
      throw new Error(
        `This export exceeds ${exportRowLimit.toLocaleString()} rows. Narrow the filters or export the current page.`,
      );
    }
    rows.push(...page.items);
    if (
      page.items.length < limit ||
      (page.total !== undefined && rows.length >= page.total)
    )
      return rows;
  }
}

/** Quote CSV cells and neutralize formula-like text in spreadsheet applications. */
export function csvCell(value: ExportCell): string {
  const text = String(value);
  const literal =
    typeof value === "string" && /^(?:[\t\r\n]|\s*[=+@-])/.test(text)
      ? "'" + text
      : text;
  return '"' + literal.replaceAll('"', '""') + '"';
}
