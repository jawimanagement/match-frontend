import type { DataTableColumnDefs, DataTableRequest as EntityDataTableRequest } from "@musthida/scoring-entities";
export interface ColumnDefs extends Omit<DataTableColumnDefs, "column"> {
    sortable: boolean;
    name: string;
}
export interface FilterProps {
    column: string;
    value: unknown;
}
// The legacy table uses name/sortable, list, and implicit filter operators.
export interface DataTableRequest extends Omit<EntityDataTableRequest, "columns" | "filter"> {
    columns: ColumnDefs[];
    filter?: FilterProps[];
}
