import { scoringTransaction } from "./transaction";
import { sessionWrites } from "./security-lock";
import type { Knex } from "knex";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { ulid } from "ulid";
import {
  ApiError,
  type AuditContext,
  type Principal,
  type SessionCache,
  type UserInfo,
} from "../../domain/v2/contracts";
import type { AuthPort, SessionTokens } from "../../application/v2/auth";
import { AuditWriter } from "./audit";
import { safeUserSchema } from "../../shared/v2/resources";
import type { V2Config } from "../../shared/v2/config";

/** Store a SHA-256 fingerprint instead of the raw token. */
export const fingerprint = (value: string) =>
  createHash("sha256").update(value).digest("hex");
/** Fingerprint sanitized user claims so cached sessions can detect stale identity data. */
const identity = (user: UserInfo) => fingerprint(JSON.stringify(user));
/** Compare equal-length fingerprints without early exit on differing bytes. */
const same = (a: string, b: string) => {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};
/** Build the shared user/role projection for login and session initialization. */
export function usersQuery(db: Knex | Knex.Transaction) {
  return db("users as u")
    .join("roles as r", "r.id", "u.roles_id")
    .select(
      "u.*",
      db.raw(
        "json_build_object('id', r.id, 'name', r.name, 'description', r.description, 'level', r.level) as roles_info",
      ),
    );
}
export class PostgresAuth implements AuthPort {
  private readonly dummyPassword = bcrypt.hashSync("unavailable-account", 10);
  /** Inject the storage, session, signing and audit dependencies. */
  constructor(
    private readonly db: Knex,
    private readonly cache: SessionCache,
    private readonly config: V2Config,
    private readonly audit: AuditWriter,
  ) {}
  /** Load active sessions and current identity fingerprints before allowing authentication. */
  async initialize() {
    const rows = await usersQuery(this.db)
      .join("user_login as s", "s.users_id", "u.id")
      .where("s.expired_at", ">", Date.now())
      .select("s.id as session_id", "s.expired_at")
      .limit(1001);
    if (rows.length > 1000)
      throw new Error("Active session cache capacity exceeded");
    this.cache.replace(
      rows.map((row) => ({
        id: String(row.session_id),
        value: {
          user_id: String(row.id),
          expires_at: Number(row.expired_at),
          identity: identity(safeUserSchema.parse(row)),
        },
      })),
    );
  }
  /** Find a username case-insensitively and keep the password hash separate from returned user claims. */
  async credentials(username: string) {
    const row = await usersQuery(this.db)
      .whereRaw("lower(u.username) = ?", [username.toLowerCase()])
      .first();
    return row
      ? { user: safeUserSchema.parse(row), password: String(row.password) }
      : null;
  }
  /** Use a dummy hash for unknown accounts so they still perform a bcrypt comparison. */
  passwordMatches(password: string, hash: string | null) {
    return bcrypt.compare(password, hash ?? this.dummyPassword);
  }
  /** Derive the CSRF value from the session ID and the dedicated secret. */
  csrf(sessionId: string) {
    return createHmac("sha256", this.config.csrfSecret)
      .update(sessionId)
      .digest("base64url");
  }
  /** Sign an access/refresh pair within the session's fixed expiry. */
  private issue(
    user: UserInfo,
    sid: string,
    refreshExpires: number,
  ): SessionTokens {
    const now = Date.now();
    const accessExpires = Math.min(
      now + this.config.accessSeconds * 1000,
      refreshExpires,
    );
    const access = jwt.sign(
      { kind: "access", sid, user_info: user },
      this.config.accessSecret,
      {
        algorithm: "HS256",
        issuer: "scoring-v2",
        audience: "scoring-webadmin",
        subject: user.id,
        jwtid: ulid(),
        expiresIn: Math.max(1, Math.floor((accessExpires - now) / 1000)),
      },
    );
    const refresh = jwt.sign(
      { kind: "refresh", sid },
      this.config.refreshSecret,
      {
        algorithm: "HS256",
        issuer: "scoring-v2",
        audience: "scoring-refresh",
        subject: user.id,
        jwtid: ulid(),
        expiresIn: Math.max(1, Math.floor((refreshExpires - now) / 1000)),
      },
    );
    return {
      access,
      refresh,
      csrf: this.csrf(sid),
      accessExpires,
      refreshExpires,
    };
  }
  /** Verify token signature, issuer, audience and required claims before trusting them. */
  private decode(token: string, refresh: boolean) {
    try {
      const value = jwt.verify(
        token,
        refresh ? this.config.refreshSecret : this.config.accessSecret,
        {
          algorithms: ["HS256"],
          issuer: "scoring-v2",
          audience: refresh ? "scoring-refresh" : "scoring-webadmin",
        },
      );
      if (
        typeof value === "string" ||
        value.kind !== (refresh ? "refresh" : "access") ||
        typeof value.sid !== "string" ||
        typeof value.sub !== "string"
      )
        throw new Error("Invalid claims");
      return value;
    } catch {
      throw new ApiError(
        401,
        "INVALID_TOKEN",
        "Session token is invalid or expired",
      );
    }
  }
  /** Validate claims and reject expired, revoked or stale sessions using the in-process cache. */
  verifyAccess(token: string): Principal {
    const claims = this.decode(token, false);
    const parsed = safeUserSchema.safeParse(claims.user_info);
    if (!parsed.success)
      throw new ApiError(401, "INVALID_TOKEN", "Invalid user claims");
    const user = parsed.data;
    const session = this.cache.get(claims.sid);
    if (
      !session ||
      session.user_id !== user.id ||
      claims.sub !== user.id ||
      session.identity !== identity(user)
    )
      throw new ApiError(
        401,
        "SESSION_REVOKED",
        "Session has been revoked; log in again",
      );
    return { user_info: user, session_id: claims.sid };
  }
  /** Extract verified refresh identity for CSRF checks before rotation. */
  verifyRefresh(token: string) {
    const claims = this.decode(token, true);
    return { session_id: String(claims.sid), user_id: String(claims.sub) };
  }
  /** Serialize session creation with other authentication and account mutations. */
  login(
    user: UserInfo,
    arena: number,
    context: AuditContext,
    expectedPasswordHash: string,
  ) {
    return sessionWrites.run(() =>
      this.loginLocked(user, arena, context, expectedPasswordHash),
    );
  }
  /** Recheck credentials under a row lock, enforce the per-user cap and persist an audited session. */
  private async loginLocked(
    user: UserInfo,
    arena: number,
    context: AuditContext,
    expectedPasswordHash: string,
  ) {
    const sid = ulid();
    const tokens = this.issue(
      user,
      sid,
      Date.now() + this.config.refreshSeconds * 1000,
    );
    try {
      // Persist the session mutation and its success audit together.
      await scoringTransaction(this.db, async (trx) => {
        // Bound sessions per user and serialize login/credential changes.
        const current = await trx("users")
          .where({ id: user.id })
          .forUpdate()
          .first();
        const currentInfo = await usersQuery(trx)
          .where("u.id", user.id)
          .first();
        if (
          !current ||
          current.password !== expectedPasswordHash ||
          identity(safeUserSchema.parse(currentInfo)) !== identity(user)
        )
          throw new ApiError(
            401,
            "CREDENTIALS_CHANGED",
            "Credentials changed; retry login",
          );
        const old = await trx("user_login")
          .where({ users_id: user.id })
          .orderBy("created_at", "desc");
        if (old.length >= 25) {
          const ids = old.slice(24).map((row) => row.id as string);
          await trx("user_login").whereIn("id", ids).delete();
          for (const id of ids) this.cache.remove(id);
        }
        await trx("user_login").insert({
          id: sid,
          users_id: user.id,
          token: fingerprint(tokens.access),
          refresh_token: fingerprint(tokens.refresh),
          expired_at: tokens.refreshExpires,
          created_at: Date.now(),
          arena,
        });
        await this.audit.success(
          trx,
          "user_login",
          sid,
          "create",
          { users_id: user.id, arena, action: "login" },
          { ...context, actor_id: user.id },
        );
      });
      this.cache.put(sid, {
        user_id: user.id,
        expires_at: tokens.refreshExpires,
        identity: identity(user),
      });
      return tokens;
    } catch (error) {
      await this.audit.failure(
        "user_login",
        sid,
        "create",
        { action: "login", users_id: user.id },
        context,
        "Session creation failed",
      );
      throw error;
    }
  }
  /** Serialize refresh rotation with other session mutations in this process. */
  refresh(token: string, context: AuditContext) {
    return sessionWrites.run(() => this.refreshLocked(token, context));
  }
  /** Rotate the locked session's fingerprints or revoke it when an old token is replayed. */
  private async refreshLocked(token: string, context: AuditContext) {
    const claims = this.verifyRefresh(token);
    try {
      // Lock the session before comparing the presented refresh fingerprint.
      const result = await scoringTransaction(this.db, async (trx) => {
        const session = await trx("user_login")
          .where({ id: claims.session_id, users_id: claims.user_id })
          .forUpdate()
          .first();
        if (!session || Number(session.expired_at) <= Date.now())
          throw new ApiError(
            401,
            "SESSION_EXPIRED",
            "Session expired; log in again",
          );
        if (!same(String(session.refresh_token), fingerprint(token))) {
          await trx("user_login").where({ id: claims.session_id }).delete();
          const row = this.audit.record(
            "user_login",
            claims.session_id,
            "update",
            "failed",
            { action: "refresh_reuse", users_id: claims.user_id },
            context,
            "Refresh token reuse detected",
          );
          await trx("logs").insert({ ...row, data: JSON.stringify(row.data) });
          return null;
        }
        const row = await usersQuery(trx).where("u.id", claims.user_id).first();
        if (!row)
          throw new ApiError(401, "SESSION_REVOKED", "User no longer exists");
        const user = safeUserSchema.parse(row);
        const tokens = this.issue(
          user,
          claims.session_id,
          Number(session.expired_at),
        );
        await trx("user_login")
          .where({ id: session.id })
          .update({
            token: fingerprint(tokens.access),
            refresh_token: fingerprint(tokens.refresh),
          });
        await this.audit.success(
          trx,
          "user_login",
          claims.session_id,
          "update",
          { action: "refresh", users_id: user.id },
          context,
        );
        return { tokens, user };
      });
      if (!result) {
        this.cache.remove(claims.session_id);
        throw new ApiError(
          401,
          "REFRESH_REUSED",
          "Refresh token reuse detected; log in again",
        );
      }
      this.cache.put(claims.session_id, {
        user_id: result.user.id,
        expires_at: result.tokens.refreshExpires,
        identity: identity(result.user),
      });
      return result.tokens;
    } catch (error) {
      if (!(error instanceof ApiError && error.code === "REFRESH_REUSED"))
        await this.audit.failure(
          "user_login",
          claims.session_id,
          "update",
          { action: "refresh" },
          context,
          "Session refresh failed",
        );
      throw error;
    }
  }
  /** Serialize logout with refresh and account changes. */
  logout(sessionId: string, userId: string, context: AuditContext) {
    return sessionWrites.run(() =>
      this.logoutLocked(sessionId, userId, context),
    );
  }
  /** Delete and audit the owned session, then clear its cached entry. */
  private async logoutLocked(
    sessionId: string,
    userId: string,
    context: AuditContext,
  ) {
    try {
      // Persist the session mutation and its success audit together.
      await scoringTransaction(this.db, async (trx) => {
        await trx("user_login")
          .where({ id: sessionId, users_id: userId })
          .delete();
        await this.audit.success(
          trx,
          "user_login",
          sessionId,
          "delete",
          { action: "logout", users_id: userId },
          context,
        );
      });
      this.cache.remove(sessionId);
    } catch (error) {
      await this.audit.failure(
        "user_login",
        sessionId,
        "delete",
        { action: "logout", users_id: userId },
        context,
        "Session logout failed",
      );
      throw error;
    }
  }
}
