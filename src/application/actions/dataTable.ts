import { getAdminClient } from "../ports/http";

import type { DataTableColumnDefs, DataTableRequest, DataTableResponse } from "@musthida/scoring-entities";

// Adapt the current admin wire format until the server adopts column/items.
export interface DataTablePayloads extends Omit<DataTableRequest, "columns" | "filter"> {
  columns: (Omit<DataTableColumnDefs, "column"> & { name: string; sortable: boolean })[];
  filter?: { column: string; value: string }[];
}

export interface DataTableResult<Row> {
  data: { list: DataTableResponse<Row>["items"]; total: DataTableResponse<Row>["total"] };
}

export async function loadDataTable<Row>(path: string, payload: DataTablePayloads): Promise<DataTableResult<Row>> {
  const client = await getAdminClient();
  const response = await client.post<DataTableResult<Row>>(path, payload);
  return response.data;
}
