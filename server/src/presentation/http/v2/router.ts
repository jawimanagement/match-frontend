import { Router } from "express";
import { ApiError } from "../../../domain/v2/contracts";
import type { AuthUseCases } from "../../../application/v2/auth";
import type { V2Config } from "../../../shared/v2/config";
import type { FailureAudit } from "../../../application/v2/audit";
import type { ChangeFeed } from "../../../application/v2/change-feed";
import { registerChangeStream } from "./change-stream";
import {
  registerCompetitionRoutes,
  type CompetitionRoutes,
} from "./competition-routes";
import { registerDocumentationRoutes } from "./documentation-routes";
import { registerRequestMiddleware, sendError, success } from "./http";
import {
  registerLogServiceRoutes,
  type LogServiceRoutes,
} from "./log-service-routes";
import { registerResourceRoutes, type ResourceRoutes } from "./resource-routes";
import { createSessionGuards, registerSessionRoutes } from "./session-routes";

export interface V2Dependencies extends CompetitionRoutes, ResourceRoutes {
  logService: LogServiceRoutes;
  /** Optional committed incoming-change notices for open screens (Server-Sent Events). */
  changes?: ChangeFeed;
  auth: AuthUseCases;
  config: V2Config;
  audit: FailureAudit;
  // Report whether the authentication cache has loaded.
  ready(): boolean;
}

export function createV2Router(deps: V2Dependencies): Router {
  const router = Router();
  const guards = createSessionGuards(deps.auth);

  registerRequestMiddleware(router, deps.config.origins);
  router.get("/health", (_req, res) => {
    success(res, { ready: deps.ready(), version: "v2" });
  });
  registerSessionRoutes(router, deps, guards);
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

  registerDocumentationRoutes(router);
  registerChangeStream(router, guards.protectedRoute, deps.changes);
  registerLogServiceRoutes(router, deps.logService, guards);
  // Specific competition routes must take precedence over generic resource IDs.
  registerCompetitionRoutes(router, deps, guards);
  registerResourceRoutes(router, deps, guards);

  router.use((_req, _res, next) =>
    next(new ApiError(404, "NOT_FOUND", "V2 endpoint not found")),
  );
  router.use(sendError);
  return router;
}
