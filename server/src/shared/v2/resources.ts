import z from "zod";
import * as e from "@musthida/scoring-entities";
import { drawWriteSchema, matchScheduleWriteSchema } from "./competition-schemas";

export interface Resource {
  table: string;
  path: string;
  listPath: string;
  deletePath: string;
  schema: z.ZodObject;
  input: z.ZodObject;
  columns: string[];
  queryColumns: Record<string, string>;
  json: string[];
  searchable: string[];
  managed: boolean;
  system: boolean;
}
const id = z.string().length(26);
const password = z
  .string()
  .min(12)
  .max(72)
  .refine(
    (value) => Buffer.byteLength(value) <= 72,
    "Password exceeds bcrypt's 72-byte limit",
  );
/** Derive routes, write DTOs and safe query metadata from the canonical entity schema. */
function resource(
  table: string,
  route: string,
  schema: z.ZodObject,
  options: {
    input?: z.ZodObject;
    columns?: string[];
    json?: string[];
    managed?: boolean;
    system?: boolean;
  } = {},
): Resource {
  const source = options.input ?? schema;
  const shape = { ...source.shape };
  for (const key of [
    "id",
    "created_at",
    "created_by",
    "updated_at",
    "updated_by",
    "increment",
    "participant_team_info",
    "verified_by",
    "verified_at",
  ])
    delete shape[key];
  if (table === "users") shape.password = password;
  for (const [key, field] of Object.entries(shape))
    if (field instanceof z.ZodNullable) shape[key] = field.default(null);
  const columns =
    options.columns ??
    Object.keys(schema.shape).filter((key) => !["users_info"].includes(key));
  const queryColumns = Object.fromEntries(
    columns
      .filter((key) => !/password|token|info|properties|data/.test(key))
      .map((key) => [key, `${table}.${key}`]),
  );
  if (table === "participant")
    Object.assign(queryColumns, {
      name: "qa.name",
      national_id: "qa.national_id",
      gender: "qa.gender",
      contingent: "qc.name",
      category: "qcat.name",
      events_id: "qt.events_id",
      weight_id: "qt.weight_id",
      contingent_id: "qt.contingent_id",
      category_id: "qw.category_id",
      age_group_id: "qw.age_group_id",
      weight_class_id: "qw.weight_class_id",
      verification_status: "qv.status",
    });
  if (table === "match_schedule" || table === "draw")
    Object.assign(queryColumns, {
      category_id: "qw.category_id",
      age_group_id: "qw.age_group_id",
      weight_class_id: "qw.weight_class_id",
      gender: "qw.gender",
    });
  if (table === "draw") queryColumns.match_status = "qm.status";
  return {
    queryColumns,
    table,
    path: route,
    listPath: table === "match_schedule" ? "/match/list" : route + "/list",
    deletePath:
      table === "match_schedule" ? "/match/delete/:id" : route + "/delete/:id",
    schema,
    input: z.object(shape).strict(),
    columns,
    json: options.json ?? [],
    searchable: Object.keys(queryColumns).filter((key) =>
      [
        "name",
        "username",
        "external_id",
        "national_id",
        "qualification",
        "reference_table",
        "reference_value",
        "message",
        "contingent",
        "category",
      ].includes(key),
    ),
    managed: options.managed ?? false,
    system: options.system ?? false,
  };
}
const weightInput = e.weightModelSchema
  .omit({ category_info: true, age_group_info: true, weight_class_info: true })
  .extend({
    category_id: id,
    age_group_id: id,
    weight_class_id: id.nullable(),
  });
export const resources: Resource[] = [
  resource("athletes", "/athletes", e.athletesModelSchema),
  resource("events", "/events", e.eventsModelSchema),
  resource("age_group", "/age/group", e.ageGroupModelSchema),
  resource("category", "/category", e.categoryModelSchema),
  resource("weight_class", "/weight/class", e.weightClassModelSchema),
  resource("contingent", "/contingent", e.contingentModelSchema),
  resource("participant", "/participant", e.participantModelSchema),
  resource(
    "participant_team",
    "/participant/team",
    e.participantTeamModelSchema,
  ),
  resource("weight", "/weight", e.weightModelSchema, {
    input: weightInput,
    columns: [
      "id",
      "external_id",
      "category_id",
      "age_group_id",
      "weight_class_id",
      "gender",
      "min_weight",
      "max_weight",
    ],
  }),
  resource("match_schedule", "/match/schedule", e.matchScheduleModelSchema, {
    input: matchScheduleWriteSchema,
    json: ["properties"],
  }),
  resource(
    "match_schedule_calls",
    "/match/calls",
    e.matchScheduleCallsModelSchema,
  ),
  resource("scores", "/scores", e.scoresModelSchema),
  resource("final_score", "/scores/final", e.finalScoreSchema),
  resource("draw", "/draw", e.drawModelSchema, {
    input: drawWriteSchema,
  }),
  resource(
    "weight_verification",
    "/weight/verification",
    e.weightVerificationModelSchema,
    {
      input: e.weightVerificationModelSchema.extend({
        verified_at: z.coerce.date().nullable(),
      }),
    },
  ),
  resource(
    "weight_verification_calls",
    "/weight/verification/calls",
    e.weightVerificationCallsModelSchema,
  ),
  resource("winner", "/winner", e.winnerModelSchema),
  resource("users", "/users", e.usersModelSchema, { managed: true }),
  resource("roles", "/roles", e.rolesModelSchema, { managed: true }),
  resource("user_login", "/sessions", e.userLoginModelSchema, { system: true }),
  resource("logs", "/logs", e.logsModelSchema, {
    json: ["data"],
    system: true,
  }),
].sort((a, b) => b.path.length - a.path.length);
export const resourceByTable = new Map(
  resources.map((value) => [value.table, value]),
);
/** Require an ID for updates and allow an omitted password to leave the current hash unchanged. */
export function writeInput(def: Resource, update = false) {
  let input = def.input;
  if (def.table === "match_schedule_calls") {
    input = input.extend({ call_count: z.number().int().min(1).max(3).optional() });
    if (!update) input = input.partial({ participant_team_id: true });
  }
  if (def.table === "users" && update)
    input = input.extend({ password: password.optional() });
  if (def.table === "draw" && update)
    input = input.extend({ draw_type: drawWriteSchema.shape.draw_type.unwrap().optional() });
  if (def.table === "match_schedule" && update)
    input = input.extend({ schedule_type: matchScheduleWriteSchema.shape.schedule_type.unwrap().optional() });
  if (def.table === "weight" && update)
    input = input.extend({ gender: weightInput.shape.gender.unwrap().optional() });
  return update ? input.extend({ id }) : input;
}
export const safeUserSchema = e.usersModelSchema
  .omit({ password: true })
  .extend({ roles_info: e.rolesModelSchema });
