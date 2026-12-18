import type { AxiosInstance } from "axios";
import type { FinishMatchRequest, StartMatchInput, BulkDateSession, BulkScheduleAssignment, ScheduleAssignment, ScheduleGenerationInput, SchedulePlan, V2Api } from "@/application/v2/contracts";
import { writeAction } from "@/application/v2/cache";
import { requestData } from "./client";
import { resourceApi } from "./resource";

/** Bind match reads and writes to the server's distinct match list and delete routes. */
export function matchScheduleApi(client: AxiosInstance) {
  return resourceApi(client, "match_schedule", { path: "/match/schedule", listPath: "/match/list", deletePath: "/match/delete" });
}

/** Assign a running number and schedule without changing bracket placements. */
export function assignScheduleApi(client: AxiosInstance) {
  return writeAction("match_schedule", ({ id, ...data }: ScheduleAssignment & { id: string }) =>
    requestData<ScheduleAssignment & { id: string }>(client, {
      method: "PUT", url: "/match/schedule/" + encodeURIComponent(id) + "/assignment", data,
    }), ["draw"]);
}

/** Preview and confirm event-scoped schedules using the same request. */
export function scheduleGenerationApi(client: AxiosInstance): V2Api["scheduleGeneration"] {
  /** Address the generator by its event ID. */
  const path = (id: string) => "/match/schedule/generate/" + encodeURIComponent(id);
  return {
    preview: ({ eventId, request }) => requestData<SchedulePlan>(client, {
      method: "POST", url: path(eventId) + "/preview", data: request,
    }),
    save: writeAction("match_schedule", ({ eventId, ...data }: ScheduleGenerationInput & { fingerprint: string }) =>
      requestData<SchedulePlan>(client, { method: "PUT", url: path(eventId), data }), ["draw", "logs"]),
  };
}

/** Assign arenas and numbers to the selected matches in one request. */
export function bulkAssignmentApi(client: AxiosInstance): V2Api["bulkAssignment"] {
  return writeAction("match_schedule", ({ eventId, ...data }: BulkScheduleAssignment & { eventId: string }) =>
    requestData<BulkScheduleAssignment>(client, {
      method: "PUT", url: "/match/schedule/bulk/" + encodeURIComponent(eventId), data,
    }), ["draw"]);
}

/** Assign one date and session to all selected matches. */
export function bulkDateSessionApi(client: AxiosInstance): V2Api["bulkDateSession"] {
  return writeAction("match_schedule", ({ eventId, ...data }: BulkDateSession & { eventId: string }) =>
    requestData<{ updated: number }>(client, {
      method: "PUT", url: "/match/schedule/bulk/" + encodeURIComponent(eventId) + "/date-session", data,
    }));
}

/** Switch the active match for the selected arena. */
export function startMatchApi(client: AxiosInstance): V2Api["startMatch"] {
  return writeAction("match_schedule", (data: StartMatchInput) =>
    requestData<{ id: string; finished_ids: string[] }>(client, { method: "PUT", url: "/match/start", data }), ["draw"]);
}

/** Finish or correct a match and refresh bracket progression and match reads. */
export function finishMatchApi(client: AxiosInstance): V2Api["finishMatch"] {
  return writeAction("match_schedule", (data: FinishMatchRequest) =>
    requestData<Awaited<ReturnType<V2Api["finishMatch"]["execute"]>>>(client, {
      method: "PUT", url: "/match/schedule/finish", data,
    }), ["draw"]);
}
