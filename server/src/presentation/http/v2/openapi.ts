import { deliveryProgressSchema } from "../../../shared/v2/log-service";
import { databaseIntegrationSettings, databaseIntegrationSave, databaseIntegrationDetail, databaseIntegrationTables, databaseIntegrationTestResult } from "../../../shared/v2/database-integrations";
import { logServiceControlBody, logServiceStatusSchema } from "../../../shared/v2/log-service";
import z from "zod";
import * as entities from "@musthida/scoring-entities";
import { startMatchBody, bulkDateSessionBody, drawBatchBody, drawGroupBody, drawGroupResult, scheduleAssignmentBody, workflowId } from "../../../shared/v2/competition-schemas";
import { drawBracketSchema, drawCandidateSchema, drawGroupSchema } from "../../../shared/v2/draw-read-schemas";
import { addPeerOpenApi } from "./peer-openapi";
import {
  resources,
  safeUserSchema,
  writeInput,
} from "../../../shared/v2/resources";

const workflowTag = "Draw and scheduling";

/** Generate request/response documentation from the same registry used by the router. */
export function buildOpenApi() {
  const paths: Record<string, unknown> = {};
  const schemas: Record<string, unknown> = {};
  /** Convert Zod DTOs into JSON Schema for Swagger. */
  const jsonSchema = (schema: z.ZodType) =>
    z.toJSONSchema(schema, { unrepresentable: "any", io: "input" });
  /** Refer to a reusable OpenAPI component by name. */
  const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
  /** Wrap the data schema in the API's success response envelope. */
  const response = (schema: unknown) => ({
    description: "Success",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            success: { const: true },
            code: { type: "integer" },
            message: { type: "string" },
            data: schema,
          },
        },
      },
    },
  });
  const errors = {
    "400": { description: "Invalid input/query" },
    "401": { description: "Missing, expired, or revoked session" },
    "403": { description: "CSRF/origin/permission rejected" },
    "404": { description: "Record not found" },
    "409": { description: "Duplicate or relationship conflict" },
    "503": {
      description:
        "Storage/authentication unavailable; no unaudited write committed",
    },
  };
  const parameters = [
    {
      name: "datatable",
      in: "query",
      schema: { type: "string" },
      description: 'JSON-encoded DataTableRequest. When supplied, this takes precedence over the flat query parameters.',
      example: JSON.stringify({ limit: 25, offset: 0, search: { column: "", value: "" }, columns: [] }),
    },
    {
      name: "limit",
      in: "query",
      schema: { type: "integer", minimum: 1, maximum: 100, default: 25 },
    },
    {
      name: "offset",
      in: "query",
      schema: { type: "integer", minimum: 0, maximum: 1000000, default: 0 },
    },
    { name: "sort", in: "query", schema: { type: "string", default: "id" } },
    {
      name: "sortDir",
      in: "query",
      schema: { type: "string", enum: ["asc", "desc"], default: "asc" },
    },
    { name: "search", in: "query", schema: { type: "string", maxLength: 200 } },
    { name: "searchColumn", in: "query", schema: { type: "string" } },
    {
      name: "filters",
      in: "query",
      schema: { type: "string" },
      description:
        'JSON array, e.g. [{"column":"events_id","operator":"=","value":"26-character-id"}]. Columns are allowlisted.',
    },
  ];
  const id = {
    name: "id",
    in: "path",
    required: true,
    schema: { type: "string", minLength: 26, maxLength: 26 },
  };
  for (const def of resources) {
    const name = def.table;
    const read =
      name === "participant"
        ? entities.infoParticipantResponseSchema.merge(
            entities.listParticipantResponseSchema,
          )
        : name === "participant_team"
          ? entities.participantTeamInfoSchema
          : name === "match_schedule"
            ? entities.listMatchScheduleSchema.extend({ weight: entities.weightModelSchema })
            : name === "weight_verification"
              ? def.schema.extend({ verified_at: z.iso.datetime().nullable() })
              : name === "users"
                ? safeUserSchema
                : name === "user_login"
                  ? entities.userLoginModelSchema.omit({
                      token: true,
                      refresh_token: true,
                      users_info: true,
                    })
                  : def.schema;
    schemas[name] = jsonSchema(read);
    schemas[name + "Create"] = jsonSchema(writeInput(def));
    schemas[name + "Update"] = jsonSchema(writeInput(def, true));
    const shared = { tags: [name], security: [{ accessCookie: [] }] };
    const item = ref(name);
    paths[def.path] = {
      get: {
        ...shared,
        operationId: `${name}_all`,
        summary: `Get ${name} records (bounded)`,
        parameters,
        responses: {
          "200": response({ type: "array", items: item }),
          ...errors,
        },
      },
      ...(!def.system
        ? {
            post: {
              ...shared,
              operationId: `${name}_create`,
              summary: `Create ${name}`,
              description:
                "IDs and audit fields are generated by the server. Create dependencies first. User and role writes require super-admin level 1.",
              requestBody: {
                required: true,
                content: {
                  "application/json": { schema: ref(name + "Create") },
                },
              },
              responses: { "201": response(item), ...errors },
            },
            put: {
              ...shared,
              operationId: `${name}_update`,
              summary: `Update ${name}`,
              description:
                "Full PUT fields plus id; omit password to retain it. User/role changes revoke affected sessions.",
              requestBody: {
                required: true,
                content: {
                  "application/json": { schema: ref(name + "Update") },
                },
              },
              responses: { "200": response(item), ...errors },
            },
          }
        : {}),
    };
    paths[def.listPath] = {
      get: {
        ...shared,
        operationId: `${name}_list`,
        summary: `Datatable ${name}`,
        parameters,
        responses: {
          "200": response({
            type: "object",
            properties: {
              items: { type: "array", items: item },
              total: { type: "integer" },
            },
          }),
          ...errors,
        },
      },
    };
    paths[def.path + "/{id}"] = {
      get: {
        ...shared,
        operationId: `${name}_detail`,
        summary: `Get ${name} detail`,
        parameters: [id],
        responses: { "200": response(item), ...errors },
      },
    };
    if (name !== "logs")
      paths[def.deletePath.replace(":id", "{id}")] = {
        delete: {
          ...shared,
          operationId: `${name}_delete`,
          summary: name === "user_login" ? "Revoke session" : `Delete ${name}`,
          parameters: [id],
          responses: {
            "200": response({
              type: "object",
              properties: { deleted: { type: "boolean" } },
            }),
            ...errors,
          },
        },
      };
  }
  schemas.UserInfo = jsonSchema(safeUserSchema);
  schemas.DrawGroup = jsonSchema(drawGroupSchema);
  schemas.DrawCandidate = jsonSchema(drawCandidateSchema);
  schemas.DrawBracket = jsonSchema(drawBracketSchema);
  schemas.DrawPlacement = jsonSchema(entities.listDrawAthletesResponseSchema);
  schemas.DrawGroupRequest = jsonSchema(drawGroupBody);
  schemas.DrawGroupResult = jsonSchema(drawGroupResult);
  schemas.DrawBatchRequest = jsonSchema(drawBatchBody);
  schemas.ScheduleAssignmentRequest = jsonSchema(scheduleAssignmentBody);
  schemas.ScheduleAssignmentResult = jsonSchema(scheduleAssignmentBody.extend({ id: workflowId }));
  schemas.BulkDateSession = jsonSchema(bulkDateSessionBody);
  schemas.BulkScheduleAssignment = jsonSchema(entities.bulkScheduleAssignmentSchema);
  schemas.GenerateScheduleRequest = jsonSchema(entities.generateScheduleRequestSchema);
  schemas.GenerateScheduleCommit = {
    type: "object", required: ["request", "fingerprint"], additionalProperties: false,
    properties: { request: ref("GenerateScheduleRequest"), fingerprint: { type: "string", pattern: "^[a-f0-9]{64}$" } },
  };
  schemas.GenerateSchedulePlan = jsonSchema(entities.generateScheduleResultSchema.extend({ fingerprint: z.string() }));
  const workflowSecurity = [{ accessCookie: [], csrfHeader: [] }];
  const drawListSecurity = [{ accessCookie: [] }];
  paths["/draw/list"] = {
    get: {
      tags: [workflowTag],
      operationId: "list_draw_groups",
      summary: "List draw groups with timestamps and team counts",
      description: "Filter on has_bracket=true and draw_type=match to list saved knockout brackets. Use id to open the bracket and weight_id to list placements.",
      security: drawListSecurity,
      parameters,
      responses: {
        "200": response({ type: "object", properties: {
          items: { type: "array", items: ref("DrawGroup") }, total: { type: "integer" },
        } }),
        ...errors,
      },
    },
  };
  paths["/draw/participant-team/list"] = {
    get: {
      tags: [workflowTag],
      operationId: "list_draw_candidates",
      summary: "List participant teams and their draw eligibility",
      description: "Filter by event_id, weight_id, gender, contingent_id, category_id, age_group_id, weight_class_id, valid, or drawed. Search member names and contingents.",
      security: drawListSecurity,
      parameters,
      responses: {
        "200": response({ type: "object", properties: {
          items: { type: "array", items: ref("DrawCandidate") }, total: { type: "integer" },
        } }),
        ...errors,
      },
    },
  };
  paths["/draw/weight/list/{id}"] = {
    get: {
      tags: [workflowTag],
      operationId: "list_weight_draw_placements",
      summary: "List draw placements for a weight",
      description: "The path ID is weight_id. Use filters on events_id, pool, or draw_type to narrow the results.",
      security: drawListSecurity,
      parameters: [{ ...id, description: "Weight ID" }, ...parameters.filter(({ name }) => !name.startsWith("search"))],
      responses: {
        "200": response({ type: "object", properties: {
          items: { type: "array", items: ref("DrawPlacement") }, total: { type: "integer" },
        } }),
        ...errors,
      },
    },
  };
  paths["/draw/group/{id}"] = {
    get: {
      tags: [workflowTag],
      operationId: "get_draw_bracket",
      summary: "Get a saved bracket with its teams and match links",
      security: drawListSecurity,
      parameters: [{ ...id, description: "Draw group ID returned by the POST or group list" }],
      responses: { "200": response(ref("DrawBracket")), ...errors },
    },
    post: {
      tags: [workflowTag],
      operationId: "save_draw_group",
      summary: "Save a knockout bracket and advance its byes",
      description: "Use the weight ID in the path and replace the example event and team IDs with existing records.",
      security: workflowSecurity,
      parameters: [{ ...id, description: "Weight ID" }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: ref("DrawGroupRequest"),
            example: {
              event_id: "01M6TBC621QYAR0S7ADAVY32YT",
              draw_type: "match",
              result: [{
                bracket_number: 1,
                teams: [
                  { participant_team_id: "01M6TBC754SPBDA8G961RSQM02", draw_number: 0, corner: "blue" },
                  { participant_team_id: "01M6TBC7TX44S8ZVEVSCW202GK", draw_number: 1, corner: "red" },
                ],
                next_bracket_number: null,
                next_corner: null,
              }],
            },
          },
        },
      },
      responses: { "201": response(ref("DrawGroupResult")), ...errors },
    },
  };
  paths["/draw/batch/{id}"] = {
    post: {
      tags: [workflowTag],
      operationId: "save_draw_batch",
      summary: "Save split brackets in consecutive pools",
      security: workflowSecurity,
      parameters: [{ ...id, description: "Weight ID" }],
      requestBody: {
        required: true,
        content: { "application/json": { schema: ref("DrawBatchRequest") } },
      },
      responses: { "201": response({ type: "array", items: ref("DrawGroupResult") }), ...errors },
    },
  };
  paths["/match/schedule/{id}/assignment"] = {
    put: {
      tags: [workflowTag],
      operationId: "assign_schedule",
      summary: "Assign date, session, arena, and running number to a pending match",
      description: "Use the match schedule ID returned by the draw endpoint.",
      security: workflowSecurity,
      parameters: [{ ...id, description: "Match schedule ID" }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: ref("ScheduleAssignmentRequest"),
            example: { date: "2026-11-08", session: "morning", arena: 1, schedule_number: 1 },
          },
        },
      },
      responses: { "200": response(ref("ScheduleAssignmentResult")), ...errors },
    },
  };
  paths["/match/schedule/bulk/{id}/date-session"] = {
    put: {
      tags: [workflowTag], operationId: "bulk_schedule_date_session",
      summary: "Assign a date and session to selected pending matches",
      security: workflowSecurity,
      parameters: [{ ...id, description: "Event ID" }],
      requestBody: { required: true, content: { "application/json": { schema: ref("BulkDateSession") } } },
      responses: { "200": response(jsonSchema(z.object({ updated: z.number().int() }))), ...errors },
    },
  };
  paths["/match/schedule/finish"] = {
    put: {
      tags: [workflowTag], operationId: "finish_match",
      summary: "Finish or correct a match and replace its next corner with the selected winner",
      description: "Draw and no winner clear the destination corner. The operator confirms corrections even when the next match has started.",
      security: workflowSecurity,
      requestBody: {
        required: true,
        content: { "application/json": { schema: jsonSchema(entities.finishMatchRequestSchema),
          example: { match_schedule_id: "01ARZ3NDEKTSV4RRFFQ69G5FAV", winner: null, remarks: null } } },
      },
      responses: { "200": response(jsonSchema(entities.matchScheduleModelSchema.pick({
        id: true, status: true, winner: true, next_match_schedule_id: true, next_corner: true,
      }))), ...errors },
    },
  };
  paths["/match/start"] = {
    put: {
      tags: [workflowTag], operationId: "start_match",
      summary: "Start a match and finish the other running matches on its arena",
      security: workflowSecurity,
      requestBody: { required: true, content: { "application/json": { schema: jsonSchema(startMatchBody) } } },
      responses: { "200": response(jsonSchema(z.object({ id: workflowId, finished_ids: z.array(workflowId) }))), ...errors },
    },
  };
  paths["/match/schedule/bulk/{id}"] = {
    put: {
      tags: [workflowTag], operationId: "bulk_schedule_assignment",
      summary: "Update arenas and schedule numbers for selected pending matches",
      security: workflowSecurity,
      parameters: [{ ...id, description: "Event ID" }],
      requestBody: { required: true, content: { "application/json": { schema: ref("BulkScheduleAssignment") } } },
      responses: { "200": response(ref("BulkScheduleAssignment")), ...errors },
    },
  };
  paths["/match/schedule/generate/{id}/preview"] = {
    post: {
      tags: [workflowTag], operationId: "preview_schedule_generation",
      summary: "Preview arena and schedule numbers for selected draw groups",
      security: workflowSecurity,
      parameters: [{ ...id, description: "Event ID" }],
      requestBody: { required: true, content: { "application/json": { schema: ref("GenerateScheduleRequest") } } },
      responses: { "200": response(ref("GenerateSchedulePlan")), ...errors },
    },
  };
  paths["/match/schedule/generate/{id}"] = {
    put: {
      tags: [workflowTag], operationId: "commit_schedule_generation",
      summary: "Save the previewed arena and schedule numbers",
      security: workflowSecurity,
      parameters: [{ ...id, description: "Event ID" }],
      requestBody: { required: true, content: { "application/json": { schema: ref("GenerateScheduleCommit") } } },
      responses: { "200": response(ref("GenerateSchedulePlan")), ...errors },
    },
  };
  paths["/auth/login"] = {
    post: {
      tags: ["Authentication"],
      summary: "Log in and set HttpOnly cookies",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["username", "password"],
              properties: {
                username: { type: "string" },
                password: { type: "string", format: "password" },
                arena: { type: "integer", default: 1, minimum: 1 },
              },
            },
          },
        },
      },
      responses: {
        "200": response({
          type: "object",
          properties: {
            user_info: ref("UserInfo"),
            access_expires_at: { type: "number" },
            refresh_expires_at: { type: "number" },
          },
        }),
        ...errors,
      },
    },
  };
  for (const method of ["refresh", "logout"])
    paths[`/auth/${method}`] = {
      post: {
        tags: ["Authentication"],
        summary:
          method === "refresh"
            ? "Rotate refresh token (fixed 7-day session)"
            : "Revoke current session and clear cookies",
        security: [{ accessCookie: [] }],
        responses: { "200": response({ type: "object" }), ...errors },
      },
    };
  paths["/auth/me"] = {
    get: {
      tags: ["Authentication"],
      summary: "Current verified user; no per-request database lookup",
      security: [{ accessCookie: [] }],
      responses: { "200": response(ref("UserInfo")), ...errors },
    },
  };
  paths["/health"] = {
    get: {
      tags: ["Health"],
      summary: "V2 readiness",
      responses: { "200": response({ type: "object" }) },
    },
  };
  paths["/log/service"] = { get: {
    tags: ["Log Service"], summary: "Live service state and sanitized configuration (super administrator)",
    security: [{ accessCookie: [] }], responses: { "200": response(jsonSchema(logServiceStatusSchema)), ...errors },
  } };
  addPeerOpenApi(paths, response, errors);
  paths["/changes/stream"] = { get: { tags: ["Log Service"], summary: "Server-Sent Events: committed incoming synchronization notices (entity kinds and event IDs only; ready, change, resync, expire)", security: [{ accessCookie: [] }],
    responses: { "200": { description: "Event stream; reconnect after expire or resync by refreshing synchronized views", content: { "text/event-stream": { schema: { type: "string" } } } }, ...errors } } };
  paths["/log/service/control"] = { put: {
    tags: ["Log Service"], summary: "Persist service enable/pause preference (delivery engine pending)",
    security: [{ accessCookie: [], csrfHeader: [] }],
    requestBody: { required: true, content: { "application/json": { schema: jsonSchema(logServiceControlBody) } } },
    responses: { "200": response(jsonSchema(logServiceStatusSchema)), ...errors },
  } };
  paths["/log/service/databases/tables"] = { get: { tags: ["Log Service"], summary: "Supported source business tables", security: [{ accessCookie: [] }], responses: { "200": response(jsonSchema(databaseIntegrationTables)), ...errors } } };
  paths["/log/service/databases/{id}"] = { get: { tags: ["Log Service"], summary: "Current database integration revision without its password", parameters: [id], security: [{ accessCookie: [] }], responses: { "200": response(jsonSchema(databaseIntegrationDetail)), ...errors } } };
  for (const [path, input, output, summary] of [
    ["/log/service/databases/test", databaseIntegrationSettings, databaseIntegrationTestResult, "Test PostgreSQL connection, table compatibility and write permissions"],
    ["/log/service/databases", databaseIntegrationSave, databaseIntegrationDetail, "Create or revise an integration using a matching successful test"],
  ] as const) paths[path] = { post: { tags: ["Log Service"], summary, security: [{ accessCookie: [], csrfHeader: [] }], requestBody: { required: true, content: { "application/json": { schema: jsonSchema(input) } } }, responses: { "200": response(jsonSchema(output)), ...errors } } };
  paths["/log/service/deliveries"] = { get: { tags: ["Log Service"], summary: "Delivery progress and sanitized errors (latest 100)", security: [{ accessCookie: [] }], responses: { "200": response(jsonSchema(deliveryProgressSchema)), ...errors } } };
  for (const [path, summary, body] of [
    ["/log/service/databases/{id}/activate", "Initialize selected tables and enable this revision", z.object({ revision_id: workflowId }).strict()],
    ["/log/service/databases/{id}/disable", "Disable new routing while retaining outstanding deliveries", z.object({}).strict()],
    ["/log/service/deliveries/{id}/retry", "Retry an attention-required source transaction", z.object({}).strict()],
  ] as const) paths[path] = { post: { tags: ["Log Service"], summary, parameters: [id], security: [{ accessCookie: [], csrfHeader: [] }], requestBody: { required: true, content: { "application/json": { schema: jsonSchema(body) } } }, responses: { "200": response({ type: "object" }), ...errors } } };
  return {
    openapi: "3.1.0",
    info: {
      title: "Scoring API v2",
      version: "2.0.0",
      description:
        "PostgreSQL canonical entities. Log in here first; cookies and X-CSRF-Token are sent automatically by this Swagger UI. No external assets are required. Public business endpoints are reserved under /v2/public and not implemented. Logs are read-only; session creation is auth-managed. Permission matrix, imports, medals/MVP and legacy workflow gaps are documented in TODOS.md.",
    },
    servers: [{ url: "/v2" }],
    tags: [{ name: "Authentication" }, { name: workflowTag }, { name: "Log Service" }],
    paths,
    components: {
      schemas,
      securitySchemes: {
        accessCookie: { type: "apiKey", in: "cookie", name: "v2_access" },
        csrfHeader: {
          type: "apiKey",
          in: "header",
          name: "X-CSRF-Token",
          description: "Swagger UI sends the session's CSRF token automatically after login.",
        },
      },
    },
  };
}
