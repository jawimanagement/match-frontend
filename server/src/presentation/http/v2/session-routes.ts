import type { Request, RequestHandler, Response, Router } from "express";
import { timingSafeEqual } from "node:crypto";
import z from "zod";
import type { AuthUseCases, SessionTokens } from "../../../application/v2/auth";
import type { FailureAudit } from "../../../application/v2/audit";
import { ApiError } from "../../../domain/v2/contracts";
import type { V2Config } from "../../../shared/v2/config";
import { getCurrentUser, getPrincipal, type V2Request } from "./current-user";
import { auditContext, requireJson, success, wrap } from "./http";

// Read a bounded token string from the expected cookie.
const token = (req: Request, name: string): string => {
  const value: unknown = req.cookies?.[name];
  if (typeof value !== "string" || value.length > 20000)
    throw new ApiError(401, "UNAUTHENTICATED", "Authentication required");
  return value;
};
// Compare session-bound CSRF values without an early byte-by-byte exit.
const same = (a: string, b: string) => {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};
/** Set the readable cookie for both the admin page and Swagger. */
function setCsrfCookie(
  res: Response,
  value: string,
  expiresAt: number,
  config: V2Config,
) {
  const options = {
    httpOnly: false,
    secure: config.secureCookies,
    sameSite: "lax" as const,
  };
  res.clearCookie("v2_csrf", { ...options, path: "/v2" });
  res.cookie("v2_csrf", value, {
    ...options,
    path: "/",
    expires: new Date(expiresAt),
  });
}

// Set HttpOnly token cookies and the readable CSRF cookie with their distinct paths.
function setCookies(res: Response, value: SessionTokens, config: V2Config) {
  const shared = {
    httpOnly: true,
    secure: config.secureCookies,
    sameSite: "lax" as const,
  };
  res.cookie("v2_access", value.access, {
    ...shared,
    path: "/v2",
    expires: new Date(value.accessExpires),
  });
  res.cookie("v2_refresh", value.refresh, {
    ...shared,
    path: "/v2/auth",
    expires: new Date(value.refreshExpires),
  });
  setCsrfCookie(res, value.csrf, value.refreshExpires, config);
}
// Expire the cookies using the same names and paths used when they were set.
function clearCookies(res: Response, config: V2Config) {
  for (const [name, path] of [
    ["v2_access", "/v2"], // HttpOnly, sent to v2 API routes
    ["v2_refresh", "/v2/auth"], // HttpOnly, sent to refresh and logout
    ["v2_csrf", "/"], // Readable by the UI at /admin/v2
  ])
    res.clearCookie(name, {
      path,
      secure: config.secureCookies,
      sameSite: "lax",
      httpOnly: name !== "v2_csrf",
    });
}

export function createSessionGuards(auth: AuthUseCases) {
  const protectedRoute: RequestHandler = (req: V2Request, _res, next) => {
    req.auth = auth.authenticate(token(req, "v2_access"));
    next();
  };

  function requireCsrf(
    req: V2Request,
    sessionId = getPrincipal(req).session_id,
  ) {
    const header = req.get("X-CSRF-Token");
    if (!header || !same(header, auth.csrf(sessionId))) {
      throw new ApiError(
        403,
        "CSRF_REJECTED",
        "Send the X-CSRF-Token cookie value in the request header",
      );
    }
  }

  function requireJsonWrite(req: V2Request) {
    requireCsrf(req);
    requireJson(req);
  }

  return { protectedRoute, requireCsrf, requireJsonWrite };
}

export type SessionGuards = ReturnType<typeof createSessionGuards>;

const loginBody = z
  .object({
    username: z.string().min(2).max(50),
    password: z.string().min(1).max(128),
    arena: z.number().int().min(1).default(1),
  })
  .strict();

export function registerSessionRoutes(
  router: Router,
  {
    auth,
    config,
    audit,
  }: { auth: AuthUseCases; config: V2Config; audit: FailureAudit },
  { protectedRoute, requireCsrf }: SessionGuards,
) {
  const buckets = new Map<string, { count: number; until: number }>();
  // Limit credential attempts per address using a bounded in-memory window.
  router.use("/auth/login", (req, _res, next) => {
    const key = req.ip ?? "local";
    const now = Date.now();
    for (const [id, bucket] of buckets)
      if (bucket.until < now) buckets.delete(id);
    if (buckets.size >= 1000 && !buckets.has(key))
      return next(new ApiError(429, "RATE_LIMIT", "Too many login attempts"));
    const bucket = buckets.get(key) ?? { count: 0, until: now + 60000 };
    bucket.count++;
    buckets.set(key, bucket);
    next(
      bucket.count > 30
        ? new ApiError(
            429,
            "RATE_LIMIT",
            "Too many login attempts; wait one minute",
          )
        : undefined,
    );
  });
  router.post(
    // Validate credentials and deliver tokens through cookies.
    "/auth/login",
    wrap(async (req, res) => {
      requireJson(req);
      const input = loginBody.parse(req.body);
      try {
        const result = await auth.login(
          input.username,
          input.password,
          input.arena,
          auditContext(req),
        );
        setCookies(res, result.tokens, config);
        return success(res, {
          user_info: result.user_info,
          access_expires_at: result.tokens.accessExpires,
          refresh_expires_at: result.tokens.refreshExpires,
        });
      } catch (error) {
        if (
          error instanceof ApiError &&
          ["INVALID_CREDENTIALS", "SESSION_LIMIT"].includes(error.code)
        )
          await audit.failure(
            "user_login",
            "login",
            "create",
            { username: input.username, action: "login_rejected" },
            auditContext(req),
            error.code,
          );
        throw error;
      }
    }),
  );
  router.post(
    // Verify refresh identity and CSRF before rotating the token pair.
    "/auth/refresh",
    wrap(async (req, res) => {
      const refresh = token(req, "v2_refresh");
      const identity = auth.refreshIdentity(refresh);
      requireCsrf(req, identity.session_id);
      try {
        const tokens = await auth.refresh(refresh, auditContext(req));
        setCookies(res, tokens, config);
        return success(res, {
          access_expires_at: tokens.accessExpires,
          refresh_expires_at: tokens.refreshExpires,
        });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401)
          clearCookies(res, config);
        throw error;
      }
    }),
  );
  router.post(
    // Revoke the session using access claims or a valid refresh cookie if access expired.
    "/auth/logout",
    wrap(async (req, res) => {
      let sessionId: string, userId: string;
      try {
        req.auth = auth.authenticate(token(req, "v2_access"));
        sessionId = req.auth.session_id;
        userId = req.auth.user_info.id;
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error;
        const identity = auth.refreshIdentity(token(req, "v2_refresh"));
        sessionId = identity.session_id;
        userId = identity.user_id;
      }
      requireCsrf(req, sessionId);
      await auth.logoutSession(sessionId, userId, {
        ...auditContext(req),
        actor_id: userId,
      });
      clearCookies(res, config);
      return success(res, { logged_out: true });
    }),
  );
  router.get(
    // Return the sanitized identity attached by the access guard.
    "/auth/me",
    protectedRoute,
    wrap((req, res) => {
      const csrf = auth.csrfCookie(getPrincipal(req).session_id);
      setCsrfCookie(res, csrf.value, csrf.expiresAt, config);
      return success(res, getCurrentUser(req));
    }),
  );
}
