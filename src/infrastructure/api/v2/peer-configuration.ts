import type { AxiosInstance } from "axios";
import type { PeerConfigurationApi, PeerConfiguration, PeerView, LocalNodeView, PeerCredential, PeerProbeResult, AuthorityRegistry, PeerModeView, AdoptionResult, ActivationResult, TransferResult } from "@/application/v2/peer-configuration";
import { requestData } from "./client";
import type { ApplicationPage, AttemptPage, DeliveryAttemptPage, PullAttemptPage } from "@/application/v2/peer-recovery";

/** Keep peer credentials behind the scoring session/CSRF adapter and invalidate only Log Service reads after writes. */
export function peerConfigurationApi(client: AxiosInstance): PeerConfigurationApi {
  return {
    applications: (after, signal) => requestData<ApplicationPage>(client, { url: "/log/service/peers/applications", signal, params: after ? { after_origin_node_id: after.origin_node_id, after_group_id: after.group_id } : undefined }),
    applicationHistory: (ref, before, signal) => requestData<AttemptPage>(client, { url: `/log/service/peers/applications/${encodeURIComponent(ref.origin_node_id)}/${encodeURIComponent(ref.group_id)}/attempts`, signal, params: before === undefined ? undefined : { before_claim: before } }),
    retryApplication: { invalidates: ["log_service"], execute: ref => requestData<{ scheduled: boolean }>(client, { method: "POST", url: `/log/service/peers/applications/${encodeURIComponent(ref.origin_node_id)}/${encodeURIComponent(ref.group_id)}/retry`, data: { confirmed: true } }) },
    forwardingHistory: (id, before, signal) => requestData<DeliveryAttemptPage>(client, { url: `/log/service/peers/forwarding/${encodeURIComponent(id)}/attempts`, signal, params: before === undefined ? undefined : { before } }),
    pullHistory: (id, before, signal) => requestData<PullAttemptPage>(client, { url: `/log/service/peers/pulls/${encodeURIComponent(id)}/attempts`, signal, params: before === undefined ? undefined : { before_claim: before } }),
    read: signal => requestData<PeerConfiguration>(client, { url: "/log/service/peers", signal, timeout: 20000 }),
    saveLocal: { invalidates: ["log_service"], execute: data => requestData<LocalNodeView>(client, { method: "PUT", url: "/log/service/peers/node", data }) },
    savePeer: { invalidates: ["log_service"], execute: data => requestData<PeerView>(client, { method: "POST", url: "/log/service/peers", data }) },
    testPeer: { invalidates: ["log_service"], execute: ({ id, revision_id }) => requestData<PeerProbeResult>(client, { method: "POST", url: `/log/service/peers/${encodeURIComponent(id)}/test`, data: { revision_id }, timeout: 20000 }) },
    issueCredential: { invalidates: ["log_service"], execute: id => requestData<PeerCredential>(client, { method: "POST", url: `/log/service/peers/${encodeURIComponent(id)}/credential`, data: { confirmed: true } }) },
    pausePeer: { invalidates: ["log_service"], execute: id => requestData<{ paused: boolean }>(client, { method: "POST", url: `/log/service/peers/${encodeURIComponent(id)}/pause`, data: { confirmed: true } }) },
    authorities: signal => requestData<AuthorityRegistry>(client, { url: "/log/service/peers/authorities", signal }),
    assignAuthority: { invalidates: ["log_service"], execute: data => requestData<AuthorityRegistry>(client, { method: "POST", url: "/log/service/peers/authorities", data }) },
    peerMode: signal => requestData<PeerModeView>(client, { url: "/log/service/peers/mode", signal, timeout: 20000 }),
    adopt: { invalidates: ["log_service"], execute: scope_id => requestData<AdoptionResult>(client, { method: "POST", url: "/log/service/peers/mode/adopt", data: { scope_id, confirmed: true }, timeout: 120000 }) },
    enablePeerMode: { invalidates: ["log_service"], execute: () => requestData<PeerModeView>(client, { method: "POST", url: "/log/service/peers/mode/enable", data: { confirmed: true }, timeout: 20000 }) },
    activatePeer: { invalidates: ["log_service"], execute: ({ id, ...data }) => requestData<ActivationResult>(client, { method: "POST", url: `/log/service/peers/${encodeURIComponent(id)}/activate`, data: { ...data, confirmed: true }, timeout: 20000 }) },
    transferExecution: { invalidates: ["log_service"], execute: data => requestData<TransferResult>(client, { method: "POST", url: "/log/service/peers/authorities/execution", data, timeout: 20000 }) },
    retryForward: { invalidates: ["log_service"], execute: id => requestData<{ scheduled: boolean }>(client, { method: "POST", url: `/log/service/peers/forwarding/${encodeURIComponent(id)}/retry`, data: { confirmed: true } }) },
  };
}
