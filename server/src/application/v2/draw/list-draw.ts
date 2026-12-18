import type { DataTableRequest } from "@musthida/scoring-entities";
import type {
  DataTableResponse,
  ListDrawAthletesResponse,
  WeightDomain,
  WeightModel,
} from "@musthida/scoring-entities";
import { ApiError } from "../../../domain/v2/contracts";
import type { DrawBracket, DrawCandidate, DrawGroupSummary } from "../../../shared/v2/draw-read-schemas";

export interface DrawGroupRow extends Omit<DrawGroupSummary, "category"> {
  weight: WeightModel;
}
export type DrawBracketRow = DrawGroupRow & Pick<DrawBracket, "event_id" | "matches" | "teams">;

export interface DrawListRepository {
  /** Read a page of distinct draw groups and their total. */
  listGroups(query: DataTableRequest): Promise<DataTableResponse<DrawGroupRow>>;
  /** Read the placements for the selected weight across draw pools. */
  listAthletes(weightId: string, query: DataTableRequest): Promise<DataTableResponse<ListDrawAthletesResponse>>;
  /** Read draw candidate teams with membership and eligibility. */
  listCandidates(query: DataTableRequest): Promise<DataTableResponse<Omit<DrawCandidate, "category"> & { weight: WeightModel }>>;
  /** Resolve a generated draw group from its representative placement. */
  getBracket(id: string): Promise<DrawBracketRow | undefined>;
}

export class ListDrawGroups {
  /** Inject the group query and weight formatting rule. */
  constructor(
    private readonly repository: Pick<DrawListRepository, "listGroups">,
    private readonly weights: WeightDomain,
  ) {}

  /** Format category labels for the requested page of draw groups. */
  async execute(query: DataTableRequest): Promise<DataTableResponse<DrawGroupSummary>> {
    const page = await this.repository.listGroups(query);
    return {
      total: page.total,
      items: page.items.map(({ weight, ...group }) => ({
        ...group,
        category: this.weights.formatCategory(weight),
      })),
    };
  }
}

export class ListDrawCandidates {
  /** Inject only the candidate read and category label formatter. */
  constructor(
    private readonly repository: Pick<DrawListRepository, "listCandidates">,
    private readonly weights: WeightDomain,
  ) {}

  /** Format labels for the current page of candidate teams. */
  async execute(query: DataTableRequest): Promise<DataTableResponse<DrawCandidate>> {
    const { total, items } = await this.repository.listCandidates(query);
    return {
      total,
      items: items.map(({ weight, ...team }) => ({
        ...team, category: this.weights.formatCategory(weight),
      })),
    };
  }
}

export class GetDrawBracket {
  /** Inject only the group detail read and category label formatter. */
  constructor(
    private readonly repository: Pick<DrawListRepository, "getBracket">,
    private readonly weights: WeightDomain,
  ) {}

  /** Read the saved bracket and format the same category label as the tables. */
  async execute(id: string): Promise<DrawBracket> {
    const group = await this.repository.getBracket(id);
    if (!group) throw new ApiError(404, "NOT_FOUND", "Draw bracket not found");
    const { weight, ...bracket } = group;
    return { ...bracket, category: this.weights.formatCategory(weight) };
  }
}

export class ListDrawAthletes {
  /** Inject the scoped placement query. */
  constructor(private readonly repository: Pick<DrawListRepository, "listAthletes">) {}

  /** Return the placements for the selected weight. */
  execute(weightId: string, query: DataTableRequest) {
    return this.repository.listAthletes(weightId, query);
  }
}
