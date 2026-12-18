import type {
  DataTableRequest,
  ResourceKey,
  Row,
  V2GlobalHelperResource,
} from "@/application/v2/contracts";
import { V2GlobalHelper } from "@/shared/lib/helpers";

const helpers: V2GlobalHelperResource = new V2GlobalHelper();

interface ViewResource {
  label: string;
  columns: DataTableRequest["columns"];
  scope?: ResourceKey;
  useNumbering?: boolean;
}

type ViewColumn = DataTableRequest["columns"][number];

/** Give display-only columns empty query settings. */
function defineColumns(
  ...columns: (string | (Pick<ViewColumn, "column"> & Partial<ViewColumn>))[]
): ViewColumn[] {
  return columns.map((column) => ({
    searchable: false,
    sortDir: "",
    ...(typeof column === "string" ? { column } : column),
  }));
}

/** Send only columns that participate in search or sorting to the API. */
export function queryColumns(columns: ViewColumn[]): ViewColumn[] {
  return columns.filter(
    ({ searchable, sortDir }) => searchable || sortDir !== "",
  );
}

export const views: Record<ResourceKey, ViewResource> = {
  events: {
    label: "Events",
    columns: defineColumns(
      { column: "name", searchable: true },
      "external_id",
      "arena",
    ),
  },
  category: {
    label: "Categories",
    columns: defineColumns(
      { column: "name", searchable: true },
      "code",
      "min_athlete",
      "max_athlete",
    ),
  },
  age_group: {
    label: "Age groups",
    columns: defineColumns({ column: "name", searchable: true }, "external_id"),
  },
  weight_class: {
    label: "Weight classes",
    columns: defineColumns({ column: "name", searchable: true }, "external_id"),
  },
  weight: {
    label: "Weights",
    columns: defineColumns(
      { column: "external_id", searchable: true },
      "category_info",
      "age_group_info",
      "weight_class_info",
      "gender",
      "min_weight",
      "max_weight",
    ),
  },
  athletes: {
    label: "Athletes",
    columns: defineColumns(
      { column: "name", searchable: true },
      "national_id",
      "gender",
      "dob",
    ),
  },
  contingent: {
    label: "Contingents",
    columns: defineColumns(
      { column: "name", searchable: true },
      "external_id",
      "events_id",
    ),
    scope: "events",
  },
  participant_team: {
    label: "Participant teams",
    columns: defineColumns("contingent_info", "weight_info"),
    scope: "events",
  },
  participant: {
    label: "Participants",
    columns: defineColumns(
      { column: "name", searchable: true },
      "contingent",
      "category",
    ),
  },
  draw: {
    label: "Drawing",
    columns: defineColumns(
      { column: "category", searchable: true },
      "pool",
      "athletes_count",
      "weight_id",
    ),
  },
  match_schedule: {
    label: "Match schedules",
    columns: defineColumns(
      { column: "schedule_number", searchable: false, sortDir: "asc" },
      "arena",
      "pool",
      { column: "qualification", searchable: true },
      "weight",
      // "session",
      "status",
    ),
    scope: "events",
    useNumbering: true,
  },
  match_schedule_calls: {
    label: "Match calls",
    columns: defineColumns(
      "match_schedule_id",
      "participant_team_id",
      "call_count",
      "created_at",
    ),
  },
  weight_verification: {
    label: "Weight verification",
    columns: defineColumns(
      "participant_team_id",
      "weight_id",
      "status",
      "verified_at",
    ),
  },
  weight_verification_calls: {
    label: "Verification calls",
    columns: defineColumns(
      "weight_verification_id",
      "call_count",
      "created_at",
    ),
  },
  scores: {
    label: "Scores",
    columns: defineColumns(
      "match_schedule_id",
      "participant_team_id",
      "score_type",
      "score",
      "status",
    ),
  },
  final_score: {
    label: "Final scores",
    columns: defineColumns(
      "match_schedule_id",
      "participant_team_id",
      "score_type",
      "score",
    ),
  },
  winner: {
    label: "Winners",
    columns: defineColumns(
      "participant_team_id",
      "match_schedule_id",
      "rank",
      "winner_status",
    ),
    scope: "events",
  },
  users: {
    label: "Users",
    columns: defineColumns(
      { column: "name", searchable: true },
      { column: "username", searchable: true },
      "roles_info",
    ),
  },
  roles: {
    label: "Roles",
    columns: defineColumns(
      { column: "name", searchable: true },
      "level",
      "description",
    ),
  },
  sessions: {
    label: "Sessions",
    columns: defineColumns("users_id", "arena", "created_at", "expired_at"),
  },
  logs: {
    label: "Audit logs",
    columns: defineColumns(
      "operation",
      { column: "reference_table", searchable: true },
      "status",
      "created_at",
    ),
  },
};

const references: Record<string, ResourceKey> = {
  events_id: "events",
  category_id: "category",
  age_group_id: "age_group",
  weight_class_id: "weight_class",
  weight_id: "weight",
  athletes_id: "athletes",
  contingent_id: "contingent",
  participant_team_id: "participant_team",
  match_schedule_id: "match_schedule",
  next_match_schedule_id: "match_schedule",
  red_corner: "participant_team",
  blue_corner: "participant_team",
  winner: "participant_team",
  weight_verification_id: "weight_verification",
  roles_id: "roles",
};
export function referenceFor(field: string): ResourceKey | undefined {
  return references[field];
}

export function fieldLabel(key: string) {
  if (key === "events_id") return "Event";
  if (key === "athletes_id") return "Athlete";
  if (key === "external_id") return "External ID";
  if (key === "schedule_number") return "Sched #";
  if (key === "id") return "ID";
  return key
    .replace(/_(id|info)$/, "")
    .replaceAll("_", " ")
    .replace(/^./, (value) => value.toUpperCase());
}

/** Use relation names in the table and pickers where the API supplies them. */
export function display(value: unknown, field?: string): string {
  if (value == null || value === "") return "—";
  if (
    typeof value === "string" &&
    field !== undefined &&
    ["name", "contingent", "category"].includes(field)
  )
    return value.toUpperCase();
  if (typeof value === "string" && field === "qualification")
    return helpers.formatQualification(value).toUpperCase();
  if (typeof value === "string" && field === "date")
    return helpers.formatDate(value);
  if (typeof value === "number" && field === "gender")
    return value === 1 ? "Male" : value === 2 ? "Female" : String(value);
  if (typeof value === "number" && field?.endsWith("_at"))
    return helpers.unixToDateTime(value);
  if (typeof value !== "object") return String(value);
  //
  const row = value as Record<string, unknown>;

  // if (row.red_corner_info || row.blue_corner_info || row.winner_info)
  //   return [row.red_corner_info, row.blue_corner_info, row.winner_info]
  //     .filter(Boolean)
  //     .map((item) =>
  //       typeof item === "number" ? display(item, "gender") : display(item),
  //     )
  //     .join(" ")
  //     .toUpperCase();

  if (row.category_info)
    return [
      row.category_info,
      row.age_group_info,
      row.gender,
      row.weight_class_info,
    ]
      .filter(Boolean)
      .map((item) =>
        typeof item === "number" ? display(item, "gender") : display(item),
      )
      .join(" ")
      .toUpperCase();

  return String(row.name ?? JSON.stringify(value));
}

export function optionLabel(row: Row) {
  if (row.contingent_info && row.weight_info)
    return `${display(row.contingent_info)} · ${display(row.weight_info)} · ${row.id.slice(-6)}`;
  if (row.category_info)
    return `${display(row)} · ${row.external_id ?? row.id.slice(-6)}`;
  if (row.bracket_number != null)
    return `Bracket ${row.bracket_number} · ${row.qualification} · ${row.id.slice(-6)}`;
  return display(row);
}
