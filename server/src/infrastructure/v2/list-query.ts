import type { DataTableRequest } from "@musthida/scoring-entities";
import type { Knex } from "knex";
import type { ListQueryFields } from "../../shared/v2/list-query";

/** Apply validated filters and escaped text search to a list query. */
export function applyListFilters<T extends Knex.QueryBuilder>(
  builder: T,
  def: ListQueryFields,
  params: DataTableRequest,
): T {
  for (const { column, operator, value } of params.filter ?? []) {
    const sqlColumn = def.queryColumns[column];
    if (Array.isArray(value)) {
      if (operator === "not in") builder.whereNotIn(sqlColumn, value);
      else builder.whereIn(sqlColumn, value);
    } else {
      builder.where(sqlColumn, operator, value);
    }
  }

  if (params.search.value) {
    const selected = params.columns.filter(({ searchable }) => searchable);
    const columns = params.search.column
      ? [params.search.column]
      : selected.length ? selected.map(({ column }) => column) : def.searchable;
    const pattern = `%${params.search.value.replace(/[\\%_]/g, "\\$&")}%`;
    builder.where(function () {
      for (const column of columns) this.orWhereILike(def.queryColumns[column], pattern);
    });
  }
  return builder;
}

/** Apply requested sort columns in order before the repository's stable ID sort. */
export function applyListOrder<T extends Knex.QueryBuilder>(
  builder: T,
  def: ListQueryFields,
  params: DataTableRequest,
): T {
  for (const { column, sortDir } of params.columns)
    if (sortDir) builder.orderBy(def.queryColumns[column], sortDir);
  return builder;
}
