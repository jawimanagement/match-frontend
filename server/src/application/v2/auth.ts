import {
  ApiError,
  type Principal,
  type SessionCache,
  type UserInfo,
  type AuditContext,
} from "../../domain/v2/contracts";

export interface Credentials {
  user: UserInfo;
  password: string;
}
export interface SessionTokens {
  access: string;
  refresh: string;
  csrf: string;
  accessExpires: number;
  refreshExpires: number;
}
export interface AuthPort {
  /** Load the sanitized account and separate hash for credential verification. */
  credentials(username: string): Promise<Credentials | null>;
  /** Persist a new session after confirming the checked credentials still match. */
  login(
    user: UserInfo,
    arena: number,
    context: AuditContext,
    expectedPasswordHash: string,
  ): Promise<SessionTokens>;
  /** Rotate the presented refresh token or revoke the session if it was replayed. */
  refresh(token: string, context: AuditContext): Promise<SessionTokens>;
  /** Revoke the session owned by this user. */
  logout(
    sessionId: string,
    userId: string,
    context: AuditContext,
  ): Promise<void>;
  /** Verify the supplied password, using an equivalent check for an unknown user. */
  passwordMatches(password: string, hash: string | null): Promise<boolean>;
  /** Return verified access claims for an active session. */
  verifyAccess(token: string): Principal;
  /** Verify refresh claims before checking session-bound CSRF. */
  verifyRefresh(token: string): { session_id: string; user_id: string };
  /** Derive the CSRF value for the supplied session ID. */
  csrf(sessionId: string): string;
}
export class AuthUseCases {
  /** Inject token/session operations and the cache without depending on their implementations. */
  constructor(
    private readonly port: AuthPort,
    private readonly cache: SessionCache,
  ) {}
  /** Fail closed until persisted sessions have been loaded into the cache. */
  private ready() {
    if (!this.cache.ready)
      throw new ApiError(
        503,
        "AUTH_NOT_READY",
        "Authentication is initializing; try again shortly",
      );
  }
  /** Verify credentials, enforce session capacity, and pass the checked hash to the adapter for a transactional recheck. */
  async login(
    username: string,
    password: string,
    arena: number,
    context: AuditContext,
  ) {
    this.ready();
    const credentials = await this.port.credentials(username);
    const validPassword = await this.port.passwordMatches(
      password,
      credentials?.password ?? null,
    );
    if (!credentials || !validPassword)
      throw new ApiError(
        401,
        "INVALID_CREDENTIALS",
        "Invalid username or password",
      );
    if (this.cache.size() >= 1000)
      throw new ApiError(503, "SESSION_LIMIT", "Session capacity reached");
    const tokens = await this.port.login(
      credentials.user,
      arena,
      context,
      credentials.password,
    );
    return { tokens, user_info: credentials.user };
  }
  /** Rotate a refresh token only after authentication state is ready. */
  refresh(token: string, context: AuditContext) {
    this.ready();
    return this.port.refresh(token, context);
  }
  /** Revoke the session identified by an already verified principal. */
  logout(principal: Principal, context: AuditContext) {
    return this.port.logout(
      principal.session_id,
      principal.user_info.id,
      context,
    );
  }
  /** Revoke an identified session when logout was authenticated through the refresh token. */
  logoutSession(sessionId: string, userId: string, context: AuditContext) {
    return this.port.logout(sessionId, userId, context);
  }
  /** Validate an access token against the active session without loading the user from PostgreSQL. */
  authenticate(token: string) {
    this.ready();
    return this.port.verifyAccess(token);
  }
  /** Verify refresh claims so the HTTP layer can check CSRF for the correct session. */
  refreshIdentity(token: string) {
    this.ready();
    return this.port.verifyRefresh(token);
  }
  /** Expose the session-bound CSRF value without leaking the signing secret. */
  csrf(sessionId: string) {
    return this.port.csrf(sessionId);
  }

  /** Reissue the readable CSRF cookie without extending the verified session. */
  csrfCookie(sessionId: string) {
    const session = this.cache.get(sessionId);
    if (!session) throw new ApiError(401, "UNAUTHENTICATED", "Authentication required");
    return { value: this.csrf(sessionId), expiresAt: session.expires_at };
  }
}
