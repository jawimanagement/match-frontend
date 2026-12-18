import type { ScheduleRepository } from "../../application/ports/schedule.repository";
import type { PersistenceDependencies } from "./dependencies";
import { createBattleScheduleRepository } from "./schedule/battle";
import { createPoolScheduleRepository } from "./schedule/pool";
import { createAllScheduleRepository } from "./schedule/all";
export default function createScheduleRepository(
  dependencies: PersistenceDependencies,
): ScheduleRepository {
  return {
    battle: createBattleScheduleRepository(dependencies),
    pool: createPoolScheduleRepository(dependencies),
    all: createAllScheduleRepository(dependencies),
  };
}
