import type { SaveDrawGroupResult } from "@musthida/scoring-entities";
import { ApiError, type AuditContext } from "../../../domain/v2/contracts";
import { planBracket, type BracketEntry, type PlannedBracket } from "../../../domain/v2/draw-bracket";

export interface DrawGroupInput {
  event_id: string;
  weight_id: string;
  result: BracketEntry[];
}

export type DrawGroupResult = SaveDrawGroupResult;

export interface DrawGroupRepository {
  /** Return a conflicting pool if any selected team already has a placement. */
  findExistingPool(teamIds: string[]): Promise<number | undefined>;
  /** Find the last pool number within this event and weight. */
  findLastPool(): Promise<number>;
  /** Save the planned matches and their draw placements and success audits together. */
  saveBracket(pool: number, bracket: PlannedBracket): Promise<DrawGroupResult>;
}

export interface DrawGroupTransaction {
  /** Lock the event and verify team ownership before handing out transaction-bound methods. */
  run<T>(input: DrawGroupInput, context: AuditContext, work: (repo: DrawGroupRepository) => Promise<T>): Promise<T>;
}

export class SaveDrawGroup {
  /** Inject a transaction boundary for this workflow. */
  constructor(private readonly transaction: DrawGroupTransaction) {}

  /** Allocate the next pool and persist a validated knockout bracket atomically. */
  execute(input: DrawGroupInput, context: AuditContext): Promise<DrawGroupResult> {
    return this.executeBatch({ ...input, brackets: [input.result] }, context).then(([group]) => group);
  }

  /** Validate the whole selection and allocate consecutive pools under one lock. */
  executeBatch(
    input: Omit<DrawGroupInput, "result"> & { brackets: BracketEntry[][] },
    context: AuditContext,
  ): Promise<DrawGroupResult[]> {
    const { brackets, ...scope } = input;
    return this.transaction.run({ ...scope, result: brackets.flat() }, context, async (repo) => {
      const planned = brackets.map(planBracket);
      const teamIds = planned.flatMap(({ matches }) =>
        matches.flatMap(({ teams }) => teams.map(({ participant_team_id }) => participant_team_id)),
      );
      if (new Set(teamIds).size !== teamIds.length)
        throw new ApiError(400, "INVALID_BRACKET", "A team can only appear in one bracket");
      const existingPool = await repo.findExistingPool(teamIds);
      if (existingPool !== undefined) {
        throw new ApiError(409, "ALREADY_DRAWN", `A submitted team already belongs to pool ${existingPool}`);
      }
      let pool = await repo.findLastPool();
      const saved: DrawGroupResult[] = [];
      for (const bracket of planned) saved.push(await repo.saveBracket(++pool, bracket));
      return saved;
    });
  }
}
