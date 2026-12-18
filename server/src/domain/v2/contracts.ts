import type { RolesModel, UsersModel } from "@musthida/scoring-entities";

export type UserInfo = Omit<UsersModel, "password"> & {
  roles_info: RolesModel;
};
export interface Principal {
  user_info: UserInfo;
  session_id: string;
}
export interface AuditContext {
  actor_id: string | null;
  request_id: string;
}
export type Entity = { id: string } & Record<string, unknown>;
export class ApiError extends Error {
  /** Carry a stable error code and client-safe message across layers. */
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
export interface SessionState {
  user_id: string;
  expires_at: number;
  identity: string;
}
export interface SessionCache {
  ready: boolean;
  /** Find an active session; expired entries must not authorize requests. */
  get(id: string): SessionState | undefined;
  /** Add or replace the metadata for a persisted session. */
  put(id: string, value: SessionState): void;
  /** Invalidate a single session by ID. */
  remove(id: string): void;
  /** Invalidate all cached sessions for a changed account. */
  removeUser(userId: string): void;
  /** Load the authoritative session set before allowing authentication. */
  replace(sessions: { id: string; value: SessionState }[]): void;
  /** Count active sessions for the capacity guard. */
  size(): number;
}
