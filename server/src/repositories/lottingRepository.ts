import jawiDB from "../services/knexJawiDB";
import { DataTableRequest } from "../utils/datatable";

const battle = {
    async list(params: DataTableRequest) {
        const baseQuery = jawiDB("undian")

        /**
         * @todo baseQuery logic
         */

        const applySearchFilter = (builder: any) => {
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

        const applyFilters = (builder: any) => {
            if (params?.filter && Array.isArray(params.filter)) {
                for (let i = 0; i < params.filter.length; i++) {
                    if (params.filter[i].column !== "" && params.filter[i].value !== "") {
                        builder.where(params.filter[i].column, "=", params.filter[i].value);
                    }
                }
            }
        }

        let sortDir = "";
        let sortColumn = "";

        params.columns.forEach(item => {
            if (item.sortDir !== "") {
                sortDir = item.sortDir;
                sortColumn = item.name;
            }
        });

        if (sortColumn !== "" && sortDir !== "") baseQuery.orderBy(sortColumn, sortDir);

        const countQuery = jawiDB("undian").count({ total: "*" })

        countQuery.where((builder) => applySearchFilter(builder));
        countQuery.where((builder) => applyFilters(builder));

        // Apply same filters to main query
        baseQuery.where((builder) => applySearchFilter(builder));

        // Apply same filters to main query
        baseQuery.where((builder) => applyFilters(builder));

        // Now apply pagination to baseQuery
        baseQuery.limit(params.limit).offset(params.offset);

        const [countResult] = await countQuery;
        const total = Number(countResult.total);

        const list = await baseQuery;

        return { list, total, query: baseQuery.toQuery() };
    }
}

const lottingRepository = {
    battle,
}

export default lottingRepository;