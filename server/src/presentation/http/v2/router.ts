import { databaseIntegrationSettings, databaseIntegrationSave } from "../../../shared/v2/database-integrations";
import type { LogServiceUseCases } from "../../../application/v2/log-service";
import { logServiceControlBody } from "../../../shared/v2/log-service";
import express, {
  Router,
  type Request,
  type Response,
  type NextFunction,
  type RequestHandler,
} from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import z from "zod";
import { ulid } from "ulid";
import { randomUUID, timingSafeEqual } from "node:crypto";
import type { FinishMatch } from "../../../application/v2/match/finish-match";
import type { StartMatch } from "../../../application/v2/match/start-match";
import { bulkDateSessionBody, startMatchBody } from "../../../shared/v2/competition-schemas";
import type { AssignBulkDateSession } from "../../../application/v2/match/bulk-date-session";
import type { BulkAssignSchedule } from "../../../application/v2/match/bulk-assignment";
import { finishMatchRequestSchema, bulkScheduleAssignmentSchema, generateScheduleRequestSchema } from "@musthida/scoring-entities";
import type { GenerateSchedule } from "../../../application/v2/match/generate-schedule";
import {
  ApiError,
  type AuditContext,
  type Entity,
} from "../../../domain/v2/contracts";
import type { AuthUseCases } from "../../../application/v2/auth";
import type { EntityPort } from "../../../application/v2/entities";
import { entityUseCases } from "../../../application/v2/entities";
import {
  resources,
  resourceByTable,
  writeInput,
  type Resource,
} from "../../../shared/v2/resources";
import { parseQuery } from "./query";
import { databaseError } from "../../../shared/v2/errors";
import type { V2Config } from "../../../shared/v2/config";
import type { SessionTokens } from "../../../application/v2/auth";
import type { FailureAudit } from "../../../application/v2/audit";
import type { SaveDrawGroup } from "../../../application/v2/draw/save-draw-group";
import type { AssignSchedule } from "../../../application/v2/match/assign-schedule";
import type {
  ListDrawGroups,
  ListDrawAthletes,
  ListDrawCandidates,
  GetDrawBracket,
} from "../../../application/v2/draw/list-draw";
import { drawCandidateQueryFields, drawGroupQueryFields } from "../../../shared/v2/draw-list-query";
import {
  drawGroupBody,
  drawBatchBody,
  scheduleAssignmentBody,
  workflowId,
} from "../../../shared/v2/competition-schemas";
import { buildOpenApi } from "./openapi";
import { getCurrentUser, getPrincipal, type V2Request } from "./current-user";
import { registerPeerConfiguration } from "./peer-configuration";
import { registerChangeStream } from "./change-stream";
import type { ChangeFeed } from "../../../application/v2/change-feed";

export interface V2Dependencies {
  /** Optional committed incoming-change notices for open screens (Server-Sent Events). */
  changes?: ChangeFeed;
  logService: Pick<LogServiceUseCases, "status" | "setEnabled" | "tables" | "database" | "testDatabase" | "saveDatabase" | "activate" | "disable" | "retry" | "deliveries"> & Partial<Pick<LogServiceUseCases, "peers">>;
  auth: AuthUseCases;
  config: V2Config;
  audit: FailureAudit;
  drawGroup: Pick<SaveDrawGroup, "execute" | "executeBatch">;
  assignSchedule: Pick<AssignSchedule, "execute">;
  generateSchedule: GenerateSchedule;
  startMatch: StartMatch;
  finishMatch: FinishMatch;
  bulkAssignSchedule: BulkAssignSchedule;
  assignBulkDateSession: AssignBulkDateSession;
  listDrawGroups: Pick<ListDrawGroups, "execute">;
  listDrawAthletes: Pick<ListDrawAthletes, "execute">;
  listDrawCandidates: Pick<ListDrawCandidates, "execute">;
  getDrawBracket: Pick<GetDrawBracket, "execute">;
  // Resolve the adapter using the actor and request ID already verified by HTTP.
  repository(def: Resource, request: Request): EntityPort;
  // Report whether the authentication cache has loaded.
  ready(): boolean;
}
// Forward sync and async handler failures to the shared error middleware.
const wrap =
  (
    handler: (
      request: V2Request,
      response: Response,
    ) => Promise<unknown> | unknown,
  ): RequestHandler =>
  (req, res, next) => {
    Promise.resolve()
      .then(() => handler(req as V2Request, res))
      .catch(next);
  };
// Correlate mutation audit records with the verified actor and HTTP request.
const context = (req: V2Request): AuditContext => ({
  actor_id: req.auth?.user_info.id ?? null,
  request_id: req.requestId!,
});
// Return the standard response envelope with the appropriate HTTP status.
const success = (res: Response, data: unknown, code = 200) =>
  res.status(code).json({ success: true, code, message: "Success", data });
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
// Register v2 middleware, auth, docs and resource routes using injected application dependencies.
export function createV2Router(deps: V2Dependencies): Router {
  const router = Router();
  // Assign request correlation and log the accessed path after the response finishes.
  router.use((req: V2Request, res, next) => {
    req.requestId = randomUUID();
    res.setHeader("X-Request-ID", req.requestId);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    // Log all requests with method, path, status code, and duration
    const colors = {
      yellow: "\x1b[33m",
      reset: "\x1b[0m",
      red: "\x1b[31m",
    };
    const started = performance.now();
    const method = req.method;
    const path = req.originalUrl.split("?")[0];
    // Log response status and duration without including query strings or request data.
    res.once("finish", () => {
      const duration = (performance.now() - started).toFixed(1);
      const colored =
        Boolean(process.stdout.isTTY) && process.env.NO_COLOR === undefined;
      const color =
        res.statusCode >= 500
          ? "\x1b[31m"
          : res.statusCode >= 400
            ? "\x1b[33m"
            : "\x1b[32m";
      const status = colored
        ? `${color}${res.statusCode}\x1b[0m`
        : String(res.statusCode);
      console.log(
        `${colors.red}[HTTP] ${colors.reset}${method} :: ${path} :: ${status} :: ${duration} ms`,
      );
    });

    next();
  });
  router.use(
    cors({
      origin: (origin, done) =>
        done(null, !origin || deps.config.origins.includes(origin)),
      credentials: true,
      allowedHeaders: ["Content-Type", "X-CSRF-Token", "Authorization"],
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    }),
  );
  // Reject unsafe requests from browser origins outside the allowlist.
  router.use((req, _res, next) => {
    const origin = req.get("origin");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      origin &&
      !deps.config.origins.includes(origin)
    )
      return next(new ApiError(403, "ORIGIN_REJECTED", "Origin not allowed"));
    next();
  });
  router.use(express.json({ limit: "256kb", strict: true }));
  router.use(cookieParser());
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
  // Explicit next() middleware: async guards must not end the request chain.
  // Verify the access cookie and attach its principal before protected handlers run.
  const protectedRoute: RequestHandler = (req: V2Request, _res, next) => {
    try {
      req.auth = deps.auth.authenticate(token(req, "v2_access"));
      next();
    } catch (error) {
      next(error);
    }
  };
  // Require the CSRF header to match the expected value for this session.
  const csrf = (req: V2Request, sid: string) => {
    const header = req.get("X-CSRF-Token");
    if (!header || !same(header, deps.auth.csrf(sid)))
      throw new ApiError(
        403,
        "CSRF_REJECTED",
        "Send the X-CSRF-Token cookie value in the request header",
      );
  };
  // Require a JSON content type for handlers that expect a structured body.
  const json = (req: Request) => {
    if (!req.is("application/json"))
      throw new ApiError(415, "JSON_REQUIRED", "Use application/json");
  };
  // Expose readiness from memory without issuing a database query.
  router.get("/health", (_req, res) => {
    success(res, { ready: deps.ready(), version: "v2" });
  });
  router.post(
    // Validate credentials and deliver tokens through cookies.
    "/auth/login",
    wrap(async (req, res) => {
      json(req);
      const input = z
        .object({
          username: z.string().min(2).max(50),
          password: z.string().min(1).max(128),
          arena: z.number().int().min(1).default(1),
        })
        .strict()
        .parse(req.body);
      try {
        const result = await deps.auth.login(
          input.username,
          input.password,
          input.arena,
          context(req),
        );
        setCookies(res, result.tokens, deps.config);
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
          await deps.audit.failure(
            "user_login",
            "login",
            "create",
            { username: input.username, action: "login_rejected" },
            context(req),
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
      const identity = deps.auth.refreshIdentity(refresh);
      csrf(req, identity.session_id);
      try {
        const tokens = await deps.auth.refresh(refresh, context(req));
        setCookies(res, tokens, deps.config);
        return success(res, {
          access_expires_at: tokens.accessExpires,
          refresh_expires_at: tokens.refreshExpires,
        });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401)
          clearCookies(res, deps.config);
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
        req.auth = deps.auth.authenticate(token(req, "v2_access"));
        sessionId = req.auth.session_id;
        userId = req.auth.user_info.id;
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error;
        const identity = deps.auth.refreshIdentity(token(req, "v2_refresh"));
        sessionId = identity.session_id;
        userId = identity.user_id;
      }
      csrf(req, sessionId);
      await deps.auth.logoutSession(sessionId, userId, {
        ...context(req),
        actor_id: userId,
      });
      clearCookies(res, deps.config);
      return success(res, { logged_out: true });
    }),
  );
  router.get(
    // Return the sanitized identity attached by the access guard.
    "/auth/me",
    protectedRoute,
    wrap((req, res) => {
      const csrf = deps.auth.csrfCookie(getPrincipal(req).session_id);
      setCsrfCookie(res, csrf.value, csrf.expiresAt, deps.config);
      return success(res, getCurrentUser(req));
    }),
  );
  // Reserve the public namespace until separate anonymous endpoints are defined.
  router.use("/public", (_req, _res, next) =>
    next(
      new ApiError(
        404,
        "PUBLIC_NOT_DEFINED",
        "Public business endpoints have not been defined yet",
      ),
    ),
  );
  const spec = buildOpenApi();
  // Serve the generated v2 contract as JSON.
  router.get("/openapi.json", (_req, res) => {
    res.json(spec);
  });
  const docsOptions = {
    swaggerUrl: "/v2/openapi.json",
    swaggerOptions: {
      validatorUrl: null,
      withCredentials: true,
      // Copy the readable CSRF cookie into Swagger's request header.
      requestInterceptor: (request: { headers: Record<string, string> }) => {
        const value = document.cookie
          .split("; ")
          .find((item) => item.startsWith("v2_csrf="))
          ?.split("=")[1];
        if (value) request.headers["X-CSRF-Token"] = decodeURIComponent(value);
        return request;
      },
    },
  };
  router.use(
    "/docs",
    swaggerUi.serveFiles(undefined, docsOptions),
    swaggerUi.setup(undefined, docsOptions),
  );
  // Keep service credentials behind the existing session and CSRF boundary.
  registerChangeStream(router, protectedRoute, deps.changes);
  registerPeerConfiguration(router, protectedRoute, deps.logService.peers, req => { csrf(req, getPrincipal(req).session_id); json(req); }, success, wrap);
  router.get("/log/service", protectedRoute, wrap(async (req, res) =>
    success(res, await deps.logService.status(getCurrentUser(req)))));
  router.put("/log/service/control", protectedRoute, wrap(async (req, res) => {
    csrf(req, getPrincipal(req).session_id);
    json(req);
    const input = logServiceControlBody.parse(req.body);
    return success(res, await deps.logService.setEnabled(input.enabled, getCurrentUser(req)));
  }));
  // Configuration operations keep connection secrets outside scoring audit payloads.
  router.get("/log/service/databases/tables", protectedRoute, wrap(async (req, res) =>
    success(res, await deps.logService.tables(getCurrentUser(req)))));
  router.get("/log/service/databases/:id", protectedRoute, wrap(async (req, res) =>
    success(res, await deps.logService.database(workflowId.parse(req.params.id), getCurrentUser(req)))));
  router.post("/log/service/databases/test", protectedRoute, wrap(async (req, res) => {
    csrf(req, getPrincipal(req).session_id); json(req);
    return success(res, await deps.logService.testDatabase(databaseIntegrationSettings.parse(req.body), getCurrentUser(req)));
  }));
  router.post("/log/service/databases", protectedRoute, wrap(async (req, res) => {
    csrf(req, getPrincipal(req).session_id); json(req);
    return success(res, await deps.logService.saveDatabase(databaseIntegrationSave.parse(req.body), getCurrentUser(req)));
  }));
  router.get("/log/service/deliveries", protectedRoute, wrap(async (req, res) => success(res, await deps.logService.deliveries(getCurrentUser(req)))));
  router.post("/log/service/databases/:id/activate", protectedRoute, wrap(async (req, res) => {
    csrf(req, getPrincipal(req).session_id); json(req);
    const body = z.object({ revision_id: workflowId }).strict().parse(req.body);
    return success(res, await deps.logService.activate(workflowId.parse(req.params.id), body.revision_id, getCurrentUser(req)));
  }));
  router.post("/log/service/databases/:id/disable", protectedRoute, wrap(async (req, res) => {
    csrf(req, getPrincipal(req).session_id); json(req); z.object({}).strict().parse(req.body);
    return success(res, await deps.logService.disable(workflowId.parse(req.params.id), getCurrentUser(req)));
  }));
  router.post("/log/service/deliveries/:id/retry", protectedRoute, wrap(async (req, res) => {
    csrf(req, getPrincipal(req).session_id); json(req); z.object({}).strict().parse(req.body);
    return success(res, await deps.logService.retry(workflowId.parse(req.params.id), getCurrentUser(req)));
  }));
  // Require level 1 for audit reads and managed identity writes.
  const authorize = (req: V2Request, def: Resource, write: boolean) => {
    const user = getCurrentUser(req);
    if (
      (def.table === "logs" || (write && def.managed)) &&
      user.roles_info.level !== 1
    )
      throw new ApiError(403, "ADMIN_REQUIRED", "Super administrator required");
  };
  /** Validate authenticated workflow input and audit DTO failures at the HTTP boundary. */
  const workflow = <T>(
    table: "draw" | "match_schedule",
    operation: "create" | "update",
    schema: z.ZodType<T>,
    execute: (
      id: string,
      input: T,
      auditContext: AuditContext,
    ) => Promise<unknown>,
  ) =>
    wrap(async (req, res) => {
      csrf(req, getPrincipal(req).session_id);
      json(req);
      let id: string;
      let input: T;
      try {
        id = workflowId.parse(req.params.id);
        input = schema.parse(req.body);
      } catch (error) {
        await deps.audit.failure(
          table,
          String(req.params.id),
          operation,
          { attempted: req.body },
          context(req),
          "VALIDATION_FAILED",
        );
        throw error;
      }
      return success(
        res,
        await execute(id, input, context(req)),
        operation === "create" ? 201 : 200,
      );
    });
  router.post(
    "/draw/group/:id",
    protectedRoute,
    workflow(
      "draw",
      "create",
      drawGroupBody,
      (weightId, { event_id, result }, auditContext) =>
        deps.drawGroup.execute(
          { event_id, weight_id: weightId, result },
          auditContext,
        ),
    ),
  );
  router.get(
    "/draw/group/:id",
    protectedRoute,
    wrap(async (req, res) =>
      success(res, await deps.getDrawBracket.execute(workflowId.parse(req.params.id))),
    ),
  );
  router.post(
    "/draw/batch/:id",
    protectedRoute,
    workflow("draw", "create", drawBatchBody, (weightId, { event_id, brackets }, auditContext) =>
      deps.drawGroup.executeBatch({ event_id, weight_id: weightId, brackets }, auditContext),
    ),
  );
  router.get(
    "/draw/participant-team/list",
    protectedRoute,
    wrap(async (req, res) =>
      success(res, await deps.listDrawCandidates.execute(parseQuery(req.query, drawCandidateQueryFields))),
    ),
  );
  router.put("/match/schedule/finish", protectedRoute, wrap(async (req, res) => {
    csrf(req, getPrincipal(req).session_id);
    json(req);
    const input = finishMatchRequestSchema.safeParse(req.body);
    if (!input.success) {
      await deps.audit.failure("match_schedule", String(req.body?.match_schedule_id ?? "unassigned"), "update",
        { attempted: req.body }, context(req), "VALIDATION_FAILED");
      throw input.error;
    }
    return success(res, await deps.finishMatch(input.data, context(req)));
  }));
  router.put("/match/start", protectedRoute, wrap(async (req, res) => {
    csrf(req, getPrincipal(req).session_id);
    json(req);
    const input = startMatchBody.safeParse(req.body);
    if (!input.success) {
      await deps.audit.failure("match_schedule", String(req.body?.id ?? "unassigned"), "update",
        { attempted: req.body }, context(req), "VALIDATION_FAILED");
      throw input.error;
    }
    return success(res, await deps.startMatch(input.data, context(req)));
  }));
  router.put(
    "/match/schedule/:id/assignment",
    protectedRoute,
    workflow(
      "match_schedule",
      "update",
      scheduleAssignmentBody,
      (id, input, auditContext) =>
        deps.assignSchedule.execute(id, input, auditContext),
    ),
  );
  router.put(
    "/match/schedule/bulk/:id",
    protectedRoute,
    workflow("match_schedule", "update", bulkScheduleAssignmentSchema,
      (id, input, auditContext) => deps.bulkAssignSchedule(id, input, auditContext)),
  );
  router.put(
    "/match/schedule/bulk/:id/date-session",
    protectedRoute,
    workflow("match_schedule", "update", bulkDateSessionBody,
      (id, input, auditContext) => deps.assignBulkDateSession(id, input, auditContext)),
  );
  router.post("/match/schedule/generate/:id/preview", protectedRoute, wrap(async (req, res) => {
    csrf(req, getPrincipal(req).session_id);
    json(req);
    const plan = await deps.generateSchedule(
      workflowId.parse(req.params.id), generateScheduleRequestSchema.parse(req.body), context(req),
    );
    return success(res, plan);
  }));
  router.put(
    "/match/schedule/generate/:id",
    protectedRoute,
    workflow("match_schedule", "update", z.object({
      request: generateScheduleRequestSchema,
      fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
    }).strict(), (id, { request, fingerprint }, auditContext) =>
      deps.generateSchedule(id, request, auditContext, fingerprint)),
  );
  // List distinct groups and drill into the placements for a weight ID.
  router.get(
    "/draw/list",
    protectedRoute,
    wrap(async (req, res) =>
      success(
        res,
        await deps.listDrawGroups.execute(
          parseQuery(req.query, drawGroupQueryFields),
        ),
      ),
    ),
  );
  router.get(
    "/draw/weight/list/:id",
    protectedRoute,
    wrap(async (req, res) => {
      const weightId = workflowId.parse(req.params.id);
      const query = parseQuery(req.query, resourceByTable.get("draw")!);
      return success(res, await deps.listDrawAthletes.execute(weightId, query));
    }),
  );
  for (const def of resources) {
    // Create use cases bound to this resource and verified request actor.
    const operations = (req: Request) =>
      entityUseCases(deps.repository(def, req));
    if (def.table !== "draw")
      router.get(
        // Return a bounded datatable page with its total.
        def.listPath,
        protectedRoute,
        wrap(async (req, res) => {
          authorize(req, def, false);
          return success(
            res,
            await operations(req).list.execute(parseQuery(req.query, def)),
          );
        }),
      );
    router.get(
      // Return a bounded collection without a total count.
      def.path,
      protectedRoute,
      wrap(async (req, res) => {
        authorize(req, def, false);
        return success(
          res,
          await operations(req).all.execute(parseQuery(req.query, def)),
        );
      }),
    );
    router.get(
      // Fetch one visible entity by its validated ID.
      def.path + "/:id",
      protectedRoute,
      wrap(async (req, res) => {
        authorize(req, def, false);
        const id = z.string().length(26).parse(req.params.id);
        const row = await operations(req).detail.execute(id);
        if (!row) throw new ApiError(404, "NOT_FOUND", "Record not found");
        return success(res, row);
      }),
    );
    if (!def.system)
      for (const method of ["post", "put"] as const)
        router[method](
          // Validate create/update input and supply server-owned fields before calling the use case.
          def.path,
          protectedRoute,
          wrap(async (req, res) => {
            csrf(req, getPrincipal(req).session_id);
            authorize(req, def, true);
            json(req);
            let input: Record<string, unknown>;
            try {
              input = writeInput(def, method === "put").parse(req.body);
            } catch (error) {
              await deps.audit.failure(
                def.table,
                String(req.body?.id ?? "unassigned"),
                method === "post" ? "create" : "update",
                { attempted: req.body },
                context(req),
                "VALIDATION_FAILED",
              );
              throw error;
            }
            const id = method === "post" ? ulid() : String(input.id);
            const now = Date.now();
            const payload: Entity = { ...input, id };
            if (method === "post" && def.columns.includes("created_at"))
              payload.created_at = def.table.endsWith("calls")
                ? new Date(now).toISOString()
                : now;
            if (method === "post" && def.columns.includes("created_by"))
              payload.created_by = getCurrentUser(req).id;
            if (def.columns.includes("updated_at")) payload.updated_at = now;
            if (def.columns.includes("updated_by"))
              payload.updated_by = getCurrentUser(req).id;
            const result = await (
              method === "post"
                ? operations(req).create
                : operations(req).update
            ).execute(payload);
            return success(res, result, method === "post" ? 201 : 200);
          }),
        );
    if (def.table !== "logs")
      router.delete(
        // Delete an entity or revoke a managed session after ownership and CSRF checks.
        def.deletePath,
        protectedRoute,
        wrap(async (req, res) => {
          csrf(req, getPrincipal(req).session_id);
          authorize(req, def, !def.system);
          const id = z.string().length(26).parse(req.params.id);
          if (def.table === "user_login") {
            const session = await operations(req).detail.execute(id);
            if (!session)
              throw new ApiError(404, "NOT_FOUND", "Session not found");
            await deps.auth.logout(
              {
                user_info: {
                  ...getCurrentUser(req),
                  id: String(session.users_id),
                },
                session_id: id,
              },
              context(req),
            );
          } else await operations(req).remove.execute(id);
          return success(res, { deleted: true });
        }),
      );
  }
  // Return the standard v2 error envelope for unregistered paths.
  router.use((_req, _res, next) =>
    next(new ApiError(404, "NOT_FOUND", "V2 endpoint not found")),
  );
  router.use(
    // Map validation, body and storage errors into client-safe responses.
    (error: unknown, req: V2Request, res: Response, _next: NextFunction) => {
      const bodyError = error as { type?: string; status?: number };
      const mapped =
        error instanceof z.ZodError
          ? new ApiError(
              400,
              "VALIDATION_FAILED",
              error.issues
                .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
                .join("; "),
            )
          : bodyError.type === "entity.too.large"
            ? new ApiError(413, "BODY_TOO_LARGE", "Request exceeds 256 KB")
            : bodyError.type === "entity.parse.failed"
              ? new ApiError(400, "INVALID_JSON", "Malformed JSON")
              : databaseError(error);
      res.status(mapped.status).json({
        success: false,
        code: mapped.status,
        error: mapped.code,
        message: mapped.message,
        request_id: req.requestId,
      });
    },
  );
  return router;
}
