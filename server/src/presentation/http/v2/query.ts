import type { DataTableRequest } from "@musthida/scoring-entities";
import type { ParsedQs } from "qs";
import z from "zod";
import { ApiError } from "../../../domain/v2/contracts";
import type { ListQueryFields } from "../../../shared/v2/list-query";

const filterSchema = z
  .object({
    column: z.string(),
    operator: z.enum(["=", "!=", ">", ">=", "<", "<=", "in", "not in"]),
    value: z.union([
      z.string(),
      z.number(),
      z.boolean(),
      z.array(z.string()).max(100),
      z.array(z.number()).max(100),
    ]),
  })
  .refine(
    ({ operator, value }) =>
      (operator === "in" || operator === "not in") === Array.isArray(value),
  );

const requestSchema = z.object({
  limit: z.number().int().min(1).max(1000),
  offset: z.number().int().min(0).max(1_000_000),
  search: z.object({ column: z.string(), value: z.string().max(200) }),
  columns: z
    .array(
      z.object({
        column: z.string(),
        sortDir: z.enum(["", "asc", "desc"]),
        searchable: z.boolean(),
      }),
    )
    .max(64),
  filter: z.array(filterSchema).max(20).optional(),
});

/** Decode a JSON query value without accepting repeated or nested parameters. */
function parseJson(value: unknown, name: string): unknown {
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      // Report malformed JSON as a client error.
    }
  }
  throw new ApiError(400, "INVALID_QUERY", `${name} must be JSON`);
}

/** Normalize the original flat query parameters for existing HTTP clients. */
function legacyRequest(input: ParsedQs) {
  const sortDir = input.sortDir ?? "asc";
  if (sortDir !== "asc" && sortDir !== "desc")
    throw new ApiError(400, "INVALID_QUERY", "sortDir must be asc or desc");
  const integer = (value: unknown, fallback: number) =>
    typeof value === "string" && /^\d+$/.test(value)
      ? Number(value)
      : (value ?? fallback);
  return {
    limit: integer(input.limit, 25),
    offset: integer(input.offset, 0),
    search: { column: input.searchColumn ?? "", value: input.search ?? "" },
    columns: [{ column: input.sort ?? "id", sortDir, searchable: false }],
    filter:
      input.filters === undefined
        ? undefined
        : parseJson(input.filters, "filters"),
  };
}

/** Validate the shared datatable request against the resource's allowlists. */
export function parseQuery(
  input: ParsedQs,
  def: ListQueryFields,
): DataTableRequest {
  const raw =
    input.datatable === undefined
      ? legacyRequest(input)
      : parseJson(input.datatable, "datatable");
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success)
    throw new ApiError(400, "INVALID_QUERY", "Invalid datatable request");

  const request = parsed.data;
  for (const column of [...request.columns, ...(request.filter ?? [])]) {
    if (!Object.hasOwn(def.queryColumns, column.column))
      throw new ApiError(400, "INVALID_COLUMN", "Unknown filter/sort column");
  }
  const searchColumns = [
    ...(request.search.column ? [request.search.column] : []),
    ...request.columns
      .filter(({ searchable }) => searchable)
      .map(({ column }) => column),
  ];
  if (searchColumns.some((column) => !def.searchable.includes(column)))
    throw new ApiError(400, "INVALID_QUERY", "Column is not searchable");
  if (request.search.value && !def.searchable.length)
    throw new ApiError(
      400,
      "INVALID_QUERY",
      "This resource has no searchable text columns",
    );
  return request;
}
