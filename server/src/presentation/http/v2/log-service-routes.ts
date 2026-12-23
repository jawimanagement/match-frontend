import type { Router } from "express";
import z from "zod";
import {
  databaseIntegrationSettings,
  databaseIntegrationSave,
} from "../../../shared/v2/database-integrations";
import { logServiceControlBody } from "../../../shared/v2/log-service";
import { workflowId } from "../../../shared/v2/competition-schemas";
import { getCurrentUser } from "./current-user";
import { success, wrap } from "./http";
import { registerPeerConfiguration } from "./peer-configuration";
import type { LogServiceUseCases } from "../../../application/v2/log-service";
import type { SessionGuards } from "./session-routes";

export type LogServiceRoutes = Pick<
  LogServiceUseCases,
  | "status"
  | "setEnabled"
  | "tables"
  | "database"
  | "testDatabase"
  | "saveDatabase"
  | "activate"
  | "disable"
  | "retry"
  | "deliveries"
> &
  Partial<Pick<LogServiceUseCases, "peers">>;

export function registerLogServiceRoutes(
  router: Router,
  service: LogServiceRoutes,
  guards: SessionGuards,
) {
  const { protectedRoute, requireJsonWrite } = guards;
  registerPeerConfiguration(router, service.peers, guards);
  router.get(
    "/log/service",
    protectedRoute,
    wrap(async (req, res) =>
      success(res, await service.status(getCurrentUser(req))),
    ),
  );
  router.put(
    "/log/service/control",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      const input = logServiceControlBody.parse(req.body);
      return success(
        res,
        await service.setEnabled(input.enabled, getCurrentUser(req)),
      );
    }),
  );
  // Configuration operations keep connection secrets outside scoring audit payloads.
  router.get(
    "/log/service/databases/tables",
    protectedRoute,
    wrap(async (req, res) =>
      success(res, await service.tables(getCurrentUser(req))),
    ),
  );
  router.get(
    "/log/service/databases/:id",
    protectedRoute,
    wrap(async (req, res) =>
      success(
        res,
        await service.database(
          workflowId.parse(req.params.id),
          getCurrentUser(req),
        ),
      ),
    ),
  );
  router.post(
    "/log/service/databases/test",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      return success(
        res,
        await service.testDatabase(
          databaseIntegrationSettings.parse(req.body),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/databases",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      return success(
        res,
        await service.saveDatabase(
          databaseIntegrationSave.parse(req.body),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.get(
    "/log/service/deliveries",
    protectedRoute,
    wrap(async (req, res) =>
      success(res, await service.deliveries(getCurrentUser(req))),
    ),
  );
  router.post(
    "/log/service/databases/:id/activate",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      const body = z
        .object({ revision_id: workflowId })
        .strict()
        .parse(req.body);
      return success(
        res,
        await service.activate(
          workflowId.parse(req.params.id),
          body.revision_id,
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/databases/:id/disable",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      z.object({}).strict().parse(req.body);
      return success(
        res,
        await service.disable(
          workflowId.parse(req.params.id),
          getCurrentUser(req),
        ),
      );
    }),
  );
  router.post(
    "/log/service/deliveries/:id/retry",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      z.object({}).strict().parse(req.body);
      return success(
        res,
        await service.retry(
          workflowId.parse(req.params.id),
          getCurrentUser(req),
        ),
      );
    }),
  );
}
