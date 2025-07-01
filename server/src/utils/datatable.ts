
export interface ColumnDefs {
    searchable: boolean;
    sortable: boolean;
    sortDir: "" | "asc" | "desc";
    name: string;
}

export interface FilterProps {
    column: string;
    value: any;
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

const searchQuery = (builder: any, params: DataTableRequest) => {
    const searchValue = `%${params.search.value}%`;
    if (params.search.value !== "") {
        if (params.search.column !== "") {
            builder.where(params.search.column, "like", searchValue);
        } else {
            params.columns.forEach((col, index) => {
                if (col.searchable) {
                    if (index === 0) {
                        builder.where(col.name, "like", searchValue);
                    } else {
                        builder.orWhere(col.name, "like", searchValue);
                    }
                }
            });
        }
    }
};

const filtersQuery = (builder: any, params: DataTableRequest) => {
    if (params?.filter && Array.isArray(params.filter)) {
        for (let i = 0; i < params.filter.length; i++) {
            if (params.filter[i].column && params.filter[i].value) {
                // console.log({ c: params.filter[i].column, v: params.filter[i].value });
                if (Array.isArray(params.filter[i].value)) {
                    if (Array.from(params.filter[i].value).length > 0) builder.whereIn(params.filter[i].column, params.filter[i].value);
                } else {
                    builder.where(params.filter[i].column, params.filter[i].value);
                }
            }
        }
    }
};

const dataTableQuery = {
    searchQuery,
    filtersQuery,
}

export default dataTableQuery;