import { ApiError, type UserInfo } from "../../domain/v2/contracts";
import type { LocalNodeSettings, LocalNodeView, PeerConfiguration, PeerSettings, PeerView, PeerCredential, PeerProbeResult, AuthorityAssignment, AuthorityRegistry, PeerModeView, AdoptionResult, ActivationBody, ActivationResult, ExecutionTransferBody, TransferResult } from "../../shared/v2/peer-configuration";
import type { ApplicationRef, ApplicationPage, AttemptPage, DeliveryAttemptPage, PullAttemptPage } from "../../shared/v2/peer-recovery";

/** Select only private configuration operations; replication payload repositories stay behind the Go service. */
export interface PeerConfigurationPort {
  peerConfiguration(): Promise<PeerConfiguration>;
  saveLocalNode(input: LocalNodeSettings, actor: string): Promise<LocalNodeView>;
  savePeer(input: PeerSettings, actor: string): Promise<PeerView>;
  testPeer(id: string, revision: string, actor: string): Promise<PeerProbeResult>;
  issuePeerCredential(id: string, actor: string): Promise<PeerCredential>;
  pausePeer(id: string, actor: string): Promise<{ paused: boolean }>;
  retryPeerForward(id: string, actor: string): Promise<{ scheduled: boolean }>;
  incomingApplications(after?: ApplicationRef): Promise<ApplicationPage>;
  applicationHistory(ref: ApplicationRef, before?: number): Promise<AttemptPage>;
  retryIncomingApplication(ref: ApplicationRef, actor: string): Promise<{ scheduled: boolean }>;
  peerAuthorities(): Promise<AuthorityRegistry>;
  assignPeerAuthority(input: AuthorityAssignment, actor: string): Promise<AuthorityRegistry>;
  peerMode(): Promise<PeerModeView>;
  adoptPeerScope(scope: string, actor: string): Promise<AdoptionResult>;
  enablePeerMode(actor: string): Promise<PeerModeView>;
  activatePeer(id: string, input: ActivationBody, actor: string): Promise<ActivationResult>;
  transferExecution(input: ExecutionTransferBody, actor: string): Promise<TransferResult>;
  forwardingHistory(id: string, before?: number): Promise<DeliveryAttemptPage>;
  pullHistory(id: string, before?: number): Promise<PullAttemptPage>;
}

/** Require super-administrator authority before any private peer request, including identity probes. */
export class PeerConfigurationUseCases {
  /** Bind the private adapter at the composition boundary. */
  constructor(private readonly service: PeerConfigurationPort) {}
  /** Read saved drafts and actual startup flags without requesting secrets. */
  read(user: UserInfo) { this.authorize(user); return this.service.peerConfiguration(); }
  /** Save node metadata while retaining the configured installation identity. */
  saveLocal(input: LocalNodeSettings, user: UserInfo) { this.authorize(user); return this.service.saveLocalNode(input, user.id); }
  /** Persist an inactive immutable connection revision with write-only bearer material. */
  savePeer(input: PeerSettings, user: UserInfo) { this.authorize(user); return this.service.savePeer(input, user.id); }
  /** Verify the exact saved revision's recipient identity. */
  testPeer(id: string, revision: string, user: UserInfo) { this.authorize(user); return this.service.testPeer(id, revision, user.id); }
  /** Issue a new credential once through an explicitly confirmed mutation. */
  issueCredential(id: string, user: UserInfo) { this.authorize(user); return this.service.issuePeerCredential(id, user.id); }
  /** Pause traffic without deleting accepted work or resampling routes. */
  pausePeer(id: string, user: UserInfo) { this.authorize(user); return this.service.pausePeer(id, user.id); }
  /** Retry the same failed forwarding obligation without changing its destination or original group. */
  retryForward(id: string, user: UserInfo) { this.authorize(user); return this.service.retryPeerForward(id, user.id); }
  /** Inspect unresolved updates in stable acceptance order without fetching their captured fields. */
  applications(after: ApplicationRef | undefined, user: UserInfo) { this.authorize(user); return this.service.incomingApplications(after); }
  /** Read a bounded page of immutable processing attempts for an exact original group. */
  applicationHistory(ref: ApplicationRef, before: number | undefined, user: UserInfo) { this.authorize(user); return this.service.applicationHistory(ref, before); }
  /** Requeue a failed original after confirmation; source authority, receipts and predecessors remain mandatory. */
  retryApplication(ref: ApplicationRef, user: UserInfo) { this.authorize(user); return this.service.retryIncomingApplication(ref, user.id); }
  /** Read the provisioning registry and its fingerprint; assigned-by identities stay in scoring storage. */
  authorities(user: UserInfo) { this.authorize(user); return this.service.peerAuthorities(); }
  /** Record a first planning owner for an event or the shared catalog; existing owners need a fenced transfer. */
  assignAuthority(input: AuthorityAssignment, user: UserInfo) { this.authorize(user); return this.service.assignPeerAuthority(input, user.id); }
  /** Read guard state and unbound record counts for this scoring database. */
  peerMode(user: UserInfo) { this.authorize(user); return this.service.peerMode(); }
  /** Bind existing records of one scope after its planning owner is assigned. */
  adopt(scope: string, user: UserInfo) { this.authorize(user); return this.service.adoptPeerScope(scope, user.id); }
  /** Enable ownership guards once every record is bound; there is no implicit enablement. */
  enablePeerMode(user: UserInfo) { this.authorize(user); return this.service.enablePeerMode(user.id); }
  /** Activate a verified peer; the service re-probes identity and registry before granting access. */
  activate(id: string, input: ActivationBody, user: UserInfo) { this.authorize(user); return this.service.activatePeer(id, input, user.id); }
  /** Delegate an event arena's execution with a fenced epoch increment (current owner first). */
  transferExecution(input: ExecutionTransferBody, user: UserInfo) { this.authorize(user); return this.service.transferExecution(input, user.id); }
  /** Read one delivery obligation's attempts, newest first. */
  forwardingHistory(id: string, before: number | undefined, user: UserInfo) { this.authorize(user); return this.service.forwardingHistory(id, before); }
  /** Read one cloud pull's claims, newest first. */
  pullHistory(id: string, before: number | undefined, user: UserInfo) { this.authorize(user); return this.service.pullHistory(id, before); }
  /** Keep peer management restricted until a finer permission matrix is defined. */
  private authorize(user: UserInfo) { if (user.roles_info.level !== 1) throw new ApiError(403, "ADMIN_REQUIRED", "Super administrator required"); }
}
