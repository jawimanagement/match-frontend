import type { Request } from "express";
import {
  ApiError,
  type Principal,
  type UserInfo,
} from "../../../domain/v2/contracts";

export type V2Request = Request & { auth?: Principal; requestId?: string };
/** Read sanitized claims populated by the auth guard; never decode a token or query storage here. */
export function getCurrentUser(request: Request): UserInfo {
  const auth = (request as V2Request).auth;
  if (!auth)
    throw new ApiError(401, "UNAUTHENTICATED", "Authentication required");
  return auth.user_info;
}
/** Return the verified user and session ID for session-scoped operations. */
export function getPrincipal(request: Request): Principal {
  getCurrentUser(request);
  return (request as V2Request).auth!;
}
