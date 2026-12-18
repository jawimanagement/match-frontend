import {
  drawTypeSchema,
  matchScheduleSessionSchema,
  matchScheduleStatusSchema,
} from "@musthida/scoring-entities";
import type { DataTableRequest, ResourceKey } from "@/application/v2/contracts";

export type FilterValues = Record<
  string,
  string | number | boolean | undefined
>;
export interface FilterField {
  key: string;
  label: string;
  resource?: ResourceKey;
  kind?: "number" | "date";
  choices?: readonly (string | number)[];
  labels?: Readonly<Record<string, string>>;
}

const event: FilterField = {
  key: "events_id",
  label: "Event",
  resource: "events",
};

const division: FilterField[] = [
  { key: "category_id", label: "Category", resource: "category" },
  { key: "age_group_id", label: "Age group", resource: "age_group" },
  { key: "weight_class_id", label: "Weight class", resource: "weight_class" },
  { key: "gender", label: "Gender", choices: [1, 2] },
];
const pool: FilterField = { key: "pool", label: "Pool", kind: "number" };

export const recordFilters: Partial<Record<ResourceKey, FilterField[]>> = {
  participant: [
    event,
    ...division,
    { key: "contingent_id", label: "Contingent", resource: "contingent" },
  ],
  weight: [event, ...division],
  match_schedule: [
    event,
    ...division,
    {
      key: "status",
      label: "Match status",
      choices: matchScheduleStatusSchema.options,
    },
    {
      key: "session",
      label: "Session",
      choices: matchScheduleSessionSchema.options,
    },
    { key: "date", label: "Match date", kind: "date" },
    { key: "arena", label: "Arena", kind: "number" },
    pool,
  ],
};

export const drawFilters: FilterField[] = [
  event,
  ...division,
  pool,
  { key: "draw_type", label: "Draw type", choices: drawTypeSchema.options },
  {
    key: "match_status",
    label: "Schedule status",
    choices: ["unassigned", ...matchScheduleStatusSchema.options],
  },
];

export const drawCandidateFilters: FilterField[] = [
  { ...event, key: "event_id" },
  ...division,
  { key: "contingent_id", label: "Contingent", resource: "contingent" },
  {
    key: "valid",
    label: "Eligibility",
    choices: ["true", "false"],
    labels: { true: "Valid", false: "Invalid" },
  },
  {
    key: "drawed",
    label: "Draw status",
    choices: ["true", "false"],
    labels: { true: "Drawn", false: "Undrawn" },
  },
];

/** Convert applied drawer values to allowlisted equality filters. */
export function listFilters(
  values: FilterValues,
): NonNullable<DataTableRequest["filter"]> {
  return Object.entries(values).flatMap(([column, value]) =>
    value == null || value === ""
      ? []
      : [
          {
            column,
            operator: Array.isArray(value) ? "in" : ("=" as const),
            value,
          },
        ],
  );
}
