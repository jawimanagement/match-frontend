
export interface ColumnDefs {
    searchable: boolean;
    sortable: boolean;
    sortDir: "" | "asc" | "desc";
    name: string;
}

export interface FilterProps {
    column: string;
    value: string;
}

export interface DataTableRequest {
    limit: number;
    offset: number;
    search: {
        column: string;
        value: string;
    },
    columns: ColumnDefs[],
    filter?: FilterProps[],
}