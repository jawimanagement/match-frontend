import type { FinishMatch } from "../../../application/v2/match/finish-match";
import type { StartMatch } from "../../../application/v2/match/start-match";
import type { AssignBulkDateSession } from "../../../application/v2/match/bulk-date-session";
import type { BulkAssignSchedule } from "../../../application/v2/match/bulk-assignment";
import type { GenerateSchedule } from "../../../application/v2/match/generate-schedule";
import type { SaveDrawGroup } from "../../../application/v2/draw/save-draw-group";
import type { AssignSchedule } from "../../../application/v2/match/assign-schedule";
import type {
  ListDrawGroups,
  ListDrawAthletes,
  ListDrawCandidates,
  GetDrawBracket,
} from "../../../application/v2/draw/list-draw";
import type { FailureAudit } from "../../../application/v2/audit";
import type { Router } from "express";
import z from "zod";
import {
  finishMatchRequestSchema,
  bulkScheduleAssignmentSchema,
  generateScheduleRequestSchema,
} from "@musthida/scoring-entities";
import {
  bulkDateSessionBody,
  drawGroupBody,
  drawBatchBody,
  scheduleAssignmentBody,
  startMatchBody,
  workflowId,
} from "../../../shared/v2/competition-schemas";
import {
  drawCandidateQueryFields,
  drawGroupQueryFields,
} from "../../../shared/v2/draw-list-query";
import { resourceByTable } from "../../../shared/v2/resources";
import type { AuditContext } from "../../../domain/v2/contracts";
import { auditContext, success, wrap } from "./http";
import { parseQuery } from "./query";
import type { SessionGuards } from "./session-routes";

export interface CompetitionRoutes {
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
}

export function registerCompetitionRoutes(
  router: Router,
  deps: CompetitionRoutes & { audit: FailureAudit },
  { protectedRoute, requireJsonWrite }: SessionGuards,
) {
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
      requireJsonWrite(req);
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
          auditContext(req),
          "VALIDATION_FAILED",
        );
        throw error;
      }
      return success(
        res,
        await execute(id, input, auditContext(req)),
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
      (weightId, { event_id, result }, audit) =>
        deps.drawGroup.execute(
          { event_id, weight_id: weightId, result },
          audit,
        ),
    ),
  );
  router.get(
    "/draw/group/:id",
    protectedRoute,
    wrap(async (req, res) =>
      success(
        res,
        await deps.getDrawBracket.execute(workflowId.parse(req.params.id)),
      ),
    ),
  );
  router.post(
    "/draw/batch/:id",
    protectedRoute,
    workflow(
      "draw",
      "create",
      drawBatchBody,
      (weightId, { event_id, brackets }, audit) =>
        deps.drawGroup.executeBatch(
          { event_id, weight_id: weightId, brackets },
          audit,
        ),
    ),
  );
  router.get(
    "/draw/participant-team/list",
    protectedRoute,
    wrap(async (req, res) =>
      success(
        res,
        await deps.listDrawCandidates.execute(
          parseQuery(req.query, drawCandidateQueryFields),
        ),
      ),
    ),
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

  router.put(
    "/match/schedule/finish",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      const input = finishMatchRequestSchema.safeParse(req.body);
      if (!input.success) {
        await deps.audit.failure(
          "match_schedule",
          String(req.body?.match_schedule_id ?? "unassigned"),
          "update",
          { attempted: req.body },
          auditContext(req),
          "VALIDATION_FAILED",
        );
        throw input.error;
      }
      return success(
        res,
        await deps.finishMatch(input.data, auditContext(req)),
      );
    }),
  );
  router.put(
    "/match/start",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      const input = startMatchBody.safeParse(req.body);
      if (!input.success) {
        await deps.audit.failure(
          "match_schedule",
          String(req.body?.id ?? "unassigned"),
          "update",
          { attempted: req.body },
          auditContext(req),
          "VALIDATION_FAILED",
        );
        throw input.error;
      }
      return success(res, await deps.startMatch(input.data, auditContext(req)));
    }),
  );
  router.put(
    "/match/schedule/:id/assignment",
    protectedRoute,
    workflow(
      "match_schedule",
      "update",
      scheduleAssignmentBody,
      (id, input, audit) => deps.assignSchedule.execute(id, input, audit),
    ),
  );
  router.put(
    "/match/schedule/bulk/:id",
    protectedRoute,
    workflow(
      "match_schedule",
      "update",
      bulkScheduleAssignmentSchema,
      (id, input, audit) => deps.bulkAssignSchedule(id, input, audit),
    ),
  );
  router.put(
    "/match/schedule/bulk/:id/date-session",
    protectedRoute,
    workflow(
      "match_schedule",
      "update",
      bulkDateSessionBody,
      (id, input, audit) => deps.assignBulkDateSession(id, input, audit),
    ),
  );
  router.post(
    "/match/schedule/generate/:id/preview",
    protectedRoute,
    wrap(async (req, res) => {
      requireJsonWrite(req);
      const plan = await deps.generateSchedule(
        workflowId.parse(req.params.id),
        generateScheduleRequestSchema.parse(req.body),
        auditContext(req),
      );
      return success(res, plan);
    }),
  );
  router.put(
    "/match/schedule/generate/:id",
    protectedRoute,
    workflow(
      "match_schedule",
      "update",
      z
        .object({
          request: generateScheduleRequestSchema,
          fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
        })
        .strict(),
      (id, { request, fingerprint }, audit) =>
        deps.generateSchedule(id, request, audit, fingerprint),
    ),
  );
}
