import type { DataTableRequest } from "../../application/contracts/datatable";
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
          if (Array.from(params.filter[i].value as unknown[]).length > 0)
            builder.whereIn(params.filter[i].column, params.filter[i].value);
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
};
export default dataTableQuery;
