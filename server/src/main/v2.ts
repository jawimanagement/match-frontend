import { LogServiceUseCases } from "../application/v2/log-service";
import { createLogServiceClient } from "../infrastructure/v2/log-service";
import type { Request } from "express";
import postgresDB from "../infrastructure/database/knexPostgresDB";
import { v2Config } from "../infrastructure/v2/config";
import { MemorySessionCache } from "../infrastructure/v2/session-cache";
import { AuditWriter } from "../infrastructure/v2/audit";
import { PostgresAuth } from "../infrastructure/v2/auth";
import { AuthUseCases } from "../application/v2/auth";
import { SaveDrawGroup } from "../application/v2/draw/save-draw-group";
import { AssignSchedule } from "../application/v2/match/assign-schedule";
import { GetDrawBracket, ListDrawCandidates, ListDrawGroups, ListDrawAthletes } from "../application/v2/draw/list-draw";
import { weightDomain } from "../domain/v2/weight";
import { createDrawListRepository } from "../infrastructure/v2/draw/list-draw";
import { createDrawGroupTransaction } from "../infrastructure/v2/draw/save-draw-group";
import { createScheduleAssignmentPort } from "../infrastructure/v2/match/assign-schedule";
import { createBulkDateSessionAssignment } from "../infrastructure/v2/match/bulk-date-session";
import { createFinishMatch } from "../infrastructure/v2/match/finish-match";
import { createStartMatch } from "../infrastructure/v2/match/start-match";
import { createBulkScheduleAssignment } from "../infrastructure/v2/match/bulk-assignment";
import { createScheduleGenerator } from "../infrastructure/v2/match/generate-schedule";
import { createEntityRepository } from "../infrastructure/v2/repository";
import { createV2Router } from "../presentation/http/v2/router";
import { createChangeListener } from "../infrastructure/v2/change-listener";
import { postgresKnexConfig } from "../infrastructure/config/postgres";
import type { ClientConfig } from "pg";
import {
  getPrincipal,
  type V2Request,
} from "../presentation/http/v2/current-user";

/** Wire the PostgreSQL adapters into HTTP and manage startup readiness and shutdown. */
export function createV2Container() {
  const config = v2Config();
  const cache = new MemorySessionCache();
  const audit = new AuditWriter(postgresDB);
  const authPort = new PostgresAuth(postgresDB, cache, config, audit);
  const auth = new AuthUseCases(authPort, cache);
  const drawLists = createDrawListRepository(postgresDB);
  const changes = createChangeListener(postgresKnexConfig(process.env).connection as ClientConfig);
  const router = createV2Router({
    changes,
    logService: new LogServiceUseCases(createLogServiceClient(process.env)),
    config,
    auth,
    audit,
    drawGroup: new SaveDrawGroup(createDrawGroupTransaction(postgresDB, audit)),
    assignSchedule: new AssignSchedule(createScheduleAssignmentPort(postgresDB, audit)),
    bulkAssignSchedule: createBulkScheduleAssignment(postgresDB, audit),
    startMatch: createStartMatch(postgresDB, audit),
    finishMatch: createFinishMatch(postgresDB, audit),
    assignBulkDateSession: createBulkDateSessionAssignment(postgresDB, audit),
    generateSchedule: createScheduleGenerator(postgresDB, audit),
    listDrawGroups: new ListDrawGroups(drawLists, weightDomain),
    listDrawAthletes: new ListDrawAthletes(drawLists),
    listDrawCandidates: new ListDrawCandidates(drawLists, weightDomain),
    getDrawBracket: new GetDrawBracket(drawLists, weightDomain),
    /** Expose cache readiness to the health route. */
    ready: () => cache.ready,
    /** Bind each repository to the verified request actor and audit request ID. */
    repository: (def, request: Request) =>
      createEntityRepository(
        postgresDB,
        def,
        getPrincipal(request),
        {
          actor_id: getPrincipal(request).user_info.id,
          request_id: (request as V2Request).requestId!,
        },
        audit,
        cache,
      ),
  });
  let loading = false;
  /** Load sessions without overlapping startup or retry attempts. */
  const initialize = async () => {
    if (loading) return;
    loading = true;
    try {
      await authPort.initialize();
    } finally {
      loading = false;
    }
  };
  /** Retry initialization while authentication is unavailable. */
  const retry = setInterval(() => {
    if (!cache.ready)
      void initialize().catch(() =>
        console.warn("V2 authentication is awaiting PostgreSQL"),
      );
  }, 30000);
  retry.unref();
  return {
    router,
    initialize,
    /** Stop readiness retries and release the PostgreSQL pool. */
    close: async () => {
      clearInterval(retry);
      await changes.close();
      await postgresDB.destroy();
    },
  };
}
