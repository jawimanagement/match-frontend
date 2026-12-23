import express, {
  type ErrorRequestHandler,
  type Request,
  type RequestHandler,
  type Response,
  type Router,
} from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { randomUUID } from "node:crypto";
import z from "zod";
import { ApiError, type AuditContext } from "../../../domain/v2/contracts";
import { databaseError } from "../../../shared/v2/errors";
import type { V2Request } from "./current-user";

// Forward sync and async handler failures to the shared error middleware.
export const wrap =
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
export const auditContext = (req: V2Request): AuditContext => ({
  actor_id: req.auth?.user_info.id ?? null,
  request_id: req.requestId!,
});
// Return the standard response envelope with the appropriate HTTP status.
export const success = (res: Response, data: unknown, code = 200) =>
  res.status(code).json({ success: true, code, message: "Success", data });

export function requireJson(req: Request) {
  if (!req.is("application/json")) {
    throw new ApiError(415, "JSON_REQUIRED", "Use application/json");
  }
}

const identifyRequest: RequestHandler = (req: V2Request, res, next) => {
  req.requestId = randomUUID();
  res.setHeader("X-Request-ID", req.requestId);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");

  const started = performance.now();
  const method = req.method;
  const path = req.originalUrl.split("?")[0];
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
      `\x1b[31m[HTTP] \x1b[0m${method} :: ${path} :: ${status} :: ${duration} ms`,
    );
  });

  next();
};

export function registerRequestMiddleware(
  router: Router,
  origins: readonly string[],
) {
  router.use(identifyRequest);
  router.use(
    cors({
      origin: (origin, done) => done(null, !origin || origins.includes(origin)),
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
      !origins.includes(origin)
    )
      return next(new ApiError(403, "ORIGIN_REJECTED", "Origin not allowed"));
    next();
  });
  router.use(express.json({ limit: "256kb", strict: true }));
  router.use(cookieParser());
}

function mapError(error: unknown): ApiError {
  if (error instanceof z.ZodError) {
    const details = error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    return new ApiError(400, "VALIDATION_FAILED", details);
  }

  const bodyError = error as { type?: string } | null | undefined;
  switch (bodyError?.type) {
    case "entity.too.large":
      return new ApiError(413, "BODY_TOO_LARGE", "Request exceeds 256 KB");
    case "entity.parse.failed":
      return new ApiError(400, "INVALID_JSON", "Malformed JSON");
    default:
      return databaseError(error);
  }
}

export const sendError: ErrorRequestHandler = (
  error: unknown,
  req: V2Request,
  res,
  _next,
) => {
  const mapped = mapError(error);
  res.status(mapped.status).json({
    success: false,
    code: mapped.status,
    error: mapped.code,
    message: mapped.message,
    request_id: req.requestId,
  });
};
