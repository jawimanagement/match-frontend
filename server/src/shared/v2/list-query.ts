/** SQL columns and text search fields exposed by a list endpoint. */
export interface ListQueryFields {
  queryColumns: Record<string, string>;
  searchable: string[];
}
