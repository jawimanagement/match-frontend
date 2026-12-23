import type { AuthUseCases } from "../../../application/v2/auth";
import type { EntityPort } from "../../../application/v2/entities";
import type { FailureAudit } from "../../../application/v2/audit";
import type { Router } from "express";
import { ulid } from "ulid";
import z from "zod";
import { writeEntity } from "../../../application/v2/entities";
import {
  ApiError,
  type AuditContext,
  type Principal,
} from "../../../domain/v2/contracts";
import {
  resources,
  writeInput,
  type Resource,
} from "../../../shared/v2/resources";
import { getCurrentUser, getPrincipal, type V2Request } from "./current-user";
import { auditContext, requireJson, success, wrap } from "./http";
import { parseQuery } from "./query";
import type { SessionGuards } from "./session-routes";

const recordId = z.string().length(26);

function authorize(req: V2Request, resource: Resource, write: boolean) {
  const user = getCurrentUser(req);
  if (
    (resource.table === "logs" || (write && resource.managed)) &&
    user.roles_info.level !== 1
  ) {
    throw new ApiError(403, "ADMIN_REQUIRED", "Super administrator required");
  }
}

export interface ResourceRoutes {
  // Resolve the adapter using the actor and request ID already verified by HTTP.
  repository(
    def: Resource,
    principal: Principal,
    audit: AuditContext,
  ): EntityPort;
}

export function registerResourceRoutes(
  router: Router,
  {
    auth,
    audit,
    repository,
  }: ResourceRoutes & { auth: AuthUseCases; audit: FailureAudit },
  { protectedRoute, requireCsrf }: SessionGuards,
) {
  for (const resource of resources) {
    const records = (req: V2Request) =>
      repository(resource, getPrincipal(req), auditContext(req));

    if (resource.table !== "draw") {
      router.get(
        resource.listPath,
        protectedRoute,
        wrap(async (req, res) => {
          authorize(req, resource, false);
          const query = parseQuery(req.query, resource);
          return success(res, await records(req).list(query));
        }),
      );
    }

    router.get(
      resource.path,
      protectedRoute,
      wrap(async (req, res) => {
        authorize(req, resource, false);
        const query = parseQuery(req.query, resource);
        return success(res, await records(req).all(query));
      }),
    );

    router.get(
      resource.path + "/:id",
      protectedRoute,
      wrap(async (req, res) => {
        authorize(req, resource, false);
        const id = recordId.parse(req.params.id);
        const row = await records(req).getById(id);
        if (!row) throw new ApiError(404, "NOT_FOUND", "Record not found");
        return success(res, row);
      }),
    );

    if (!resource.system) {
      const save = (operation: "create" | "update") =>
        wrap(async (req, res) => {
          requireCsrf(req);
          authorize(req, resource, true);
          requireJson(req);

          const creating = operation === "create";
          const parsed = writeInput(resource, !creating).safeParse(req.body);
          if (!parsed.success) {
            await audit.failure(
              resource.table,
              String(req.body?.id ?? "unassigned"),
              operation,
              { attempted: req.body },
              auditContext(req),
              "VALIDATION_FAILED",
            );
            throw parsed.error;
          }

          const id = creating ? ulid() : String(parsed.data.id);
          const result = await writeEntity(
            records(req),
            parsed.data,
            { operation, id },
            {
              actorId: getCurrentUser(req).id,
              timestamp: Date.now(),
              columns: resource.columns,
              creationTimestamp: resource.table.endsWith("calls")
                ? "iso"
                : "epoch",
            },
          );
          return success(res, result, creating ? 201 : 200);
        });

      router.post(resource.path, protectedRoute, save("create"));
      router.put(resource.path, protectedRoute, save("update"));
    }

    if (resource.table !== "logs") {
      router.delete(
        resource.deletePath,
        protectedRoute,
        wrap(async (req, res) => {
          requireCsrf(req);
          authorize(req, resource, !resource.system);
          const id = recordId.parse(req.params.id);

          if (resource.table === "user_login") {
            const session = await records(req).getById(id);
            if (!session)
              throw new ApiError(404, "NOT_FOUND", "Session not found");
            await auth.logout(
              {
                user_info: {
                  ...getCurrentUser(req),
                  id: String(session.users_id),
                },
                session_id: id,
              },
              auditContext(req),
            );
          } else {
            await records(req).delete(id);
          }
          return success(res, { deleted: true });
        }),
      );
    }
  }
}
