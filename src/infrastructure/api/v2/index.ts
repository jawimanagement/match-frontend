import { logServiceApi } from "./log-service";
import type { OpenApiDocument, UserInfo, V2Api } from "@/application/v2/contracts";
import { writeAction } from "@/application/v2/cache";
import { categoryApi } from "./category";
import { createV2Client, requestData } from "./client";
import { drawApi } from "./draw";
import { assignScheduleApi, bulkAssignmentApi, bulkDateSessionApi, matchScheduleApi, scheduleGenerationApi, startMatchApi, finishMatchApi } from "./match-schedule";
import { resourceApi } from "./resource";
import { changeStreamApi } from "./changes";

/** Assemble the v2 adapters behind the application contract. */
export function createV2Api(options: Parameters<typeof createV2Client>[0]): V2Api {
  const client = createV2Client(options);
  return {
    logService: logServiceApi(client),
    changes: changeStreamApi(options.baseURL),
    resources: {
      events: resourceApi(client, "events", { path: "/events" }),
      category: categoryApi(client),
      age_group: resourceApi(client, "age_group", { path: "/age/group" }),
      weight_class: resourceApi(client, "weight_class", { path: "/weight/class" }),
      weight: resourceApi(client, "weight", { path: "/weight" }),
      athletes: resourceApi(client, "athletes", { path: "/athletes" }),
      contingent: resourceApi(client, "contingent", { path: "/contingent" }),
      participant_team: resourceApi(client, "participant_team", { path: "/participant/team" }),
      participant: resourceApi(client, "participant", { path: "/participant" }),
      draw: resourceApi(client, "draw", { path: "/draw" }),
      match_schedule: matchScheduleApi(client),
      match_schedule_calls: resourceApi(client, "match_schedule_calls", { path: "/match/calls" }),
      weight_verification: resourceApi(client, "weight_verification", { path: "/weight/verification" }),
      weight_verification_calls: resourceApi(client, "weight_verification_calls", { path: "/weight/verification/calls" }),
      scores: resourceApi(client, "scores", { path: "/scores" }),
      final_score: resourceApi(client, "final_score", { path: "/scores/final" }),
      winner: resourceApi(client, "winner", { path: "/winner" }),
      users: resourceApi(client, "users", { path: "/users" }),
      roles: resourceApi(client, "roles", { path: "/roles" }),
      sessions: resourceApi(client, "sessions", { path: "/sessions", access: "revoke" }),
      logs: resourceApi(client, "logs", { path: "/logs", access: "read" }),
    },
    auth: {
      me: signal => requestData<UserInfo>(client, { url: "/auth/me", signal }),
      login: writeAction("auth", data => requestData<{ user_info: UserInfo }>(client, { method: "POST", url: "/auth/login", data }), ["sessions"]),
      logout: writeAction("auth", () => requestData<{ logged_out: boolean }>(client, { method: "POST", url: "/auth/logout" }), ["sessions"]),
    },
    draw: drawApi(client),
    scheduleGeneration: scheduleGenerationApi(client),
    bulkDateSession: bulkDateSessionApi(client),
    finishMatch: finishMatchApi(client),
    startMatch: startMatchApi(client),
    bulkAssignment: bulkAssignmentApi(client),
    assignment: assignScheduleApi(client),
    openapi: async signal => (await client.get<OpenApiDocument>("/openapi.json", { signal })).data,
    health: signal => requestData(client, { url: "/health", signal }),
  };
}
