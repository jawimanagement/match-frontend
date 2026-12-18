import type { Request } from "express";
import type { ColumnDefs, DataTableRequest } from "../../application/contracts/datatable";
export function parseDataTableRequest(req: Request): DataTableRequest {
    const body = req.body as Record<string, unknown>;
    const search = body.search as {
        column?: string;
        value?: unknown;
    } | undefined;
    return {
        limit: Number(body.limit) || 10,
        offset: Number(body.offset) || 0,
        search: typeof search?.value === "string"
            ? { column: search.column ?? "", value: search.value }
            : { column: "", value: "" },
        columns: Array.isArray(body.columns)
            ? (Array.from(body.columns) as ColumnDefs[])
            : [],
    };
}
