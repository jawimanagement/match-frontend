import type { AxiosInstance } from "axios";
import type { DrawModel } from "@musthida/scoring-entities";
import type { DrawBracket, DrawCandidate, DrawGroupInput, DrawGroupResult, DrawGroupSummary, Page, V2Api } from "@/application/v2/contracts";
import { writeAction } from "@/application/v2/cache";
import { requestData } from "./client";

/** Bind grouped draw reads, weight placements and bracket creation. */
export function drawApi(client: AxiosInstance): V2Api["draw"] {
  return {
    candidates: (params, signal) => requestData<Page<DrawCandidate>>(client, { url: "/draw/participant-team/list", signal }, params),
    bracket: (id, signal) => requestData<DrawBracket>(client, { url: "/draw/group/" + encodeURIComponent(id), signal }),
    groups: (params, signal) => requestData<Page<DrawGroupSummary>>(client, { url: "/draw/list", signal }, params),
    placements: (id, params, signal) => requestData<Page<DrawModel>>(client, { url: "/draw/weight/list/" + encodeURIComponent(id), signal }, params),
    save: writeAction("draw", ({ weightId, ...data }: DrawGroupInput) => requestData<DrawGroupResult>(client, {
      method: "POST", url: "/draw/group/" + encodeURIComponent(weightId), data,
    }), ["match_schedule"]),
    saveBatch: writeAction("draw", ({ weightId, ...data }) => requestData<DrawGroupResult[]>(client, {
      method: "POST", url: "/draw/batch/" + encodeURIComponent(weightId), data,
    }), ["match_schedule"]),
  };
}
