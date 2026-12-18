import type { ChangeStreamApi } from "./changes";
import type { LogServiceApi } from "./log-service";
import type {
  BulkScheduleAssignment,
  DataTableRequest,
  DataTableResponse,
  DrawBracketResponse,
  FinishMatchRequest,
  MatchWinReason,
  MatchScheduleModel,
  DrawModel,
  GenerateScheduleRequest,
  GenerateScheduleResult,
  ListDrawParticipantTeamsSchema,
  ListDrawGroupResponse,
  MatchScheduleSession,
  RolesModel,
  SaveDrawGroupRequest,
  SaveDrawGroupResult,
  UsersModel,
} from "@musthida/scoring-entities";

export const resourceKeys = [
  "events",
  "category",
  "age_group",
  "weight_class",
  "weight",
  "athletes",
  "contingent",
  "participant_team",
  "participant",
  "draw",
  "match_schedule",
  "match_schedule_calls",
  "weight_verification",
  "weight_verification_calls",
  "scores",
  "final_score",
  "winner",
  "users",
  "roles",
  "sessions",
  "logs",
] as const;

export type ResourceKey = (typeof resourceKeys)[number];
export type QueryPrefix = ResourceKey | "auth" | "health" | "openapi" | "log_service";
export type Row = { id: string } & Record<string, unknown>;
export type Fields = Record<string, unknown>;
export type UserInfo = Omit<UsersModel, "password"> & {
  roles_info: RolesModel;
};

export type { FinishMatchRequest, MatchWinReason, BulkScheduleAssignment, DataTableRequest, GenerateScheduleRequest };
export type SchedulePlan = GenerateScheduleResult & { fingerprint: string };
export interface ScheduleGenerationInput {
  eventId: string;
  request: GenerateScheduleRequest;
}
export type Page<T> = DataTableResponse<T>;

export interface Write<Input, Output> {
  invalidates: readonly QueryPrefix[];
  execute(input: Input): Promise<Output>;
}
export interface ResourceApi {
  all(params: DataTableRequest, signal?: AbortSignal): Promise<Row[]>;
  list(params: DataTableRequest, signal?: AbortSignal): Promise<Page<Row>>;
  detail(id: string, signal?: AbortSignal): Promise<Row>;
  create?: Write<Fields, Row>;
  update?: Write<Row, Row>;
  remove?: Write<string, { deleted: boolean }>;
}

export type Corner = "blue" | "red";
export type DrawGroupInput = SaveDrawGroupRequest & { weightId: string };
export type DrawBatchInput = Omit<DrawGroupInput, "result"> & { brackets: DrawGroupInput["result"][] };
export type DrawGroupResult = SaveDrawGroupResult;
export type DrawCandidate = ListDrawParticipantTeamsSchema;
export type DrawGroupSummary = ListDrawGroupResponse;
export type DrawBracket = DrawBracketResponse;
export interface BulkDateSession {
  ids: string[];
  date: string;
  session: MatchScheduleSession;
}
export interface StartMatchInput {
  id: string;
  events_id: string;
  arena: number;
}
export interface ScheduleAssignment {
  date: string;
  arena: number;
  session: MatchScheduleSession;
  schedule_number: number;
}
export interface FieldSchema {
  type?: string;
  title?: string;
  description?: string;
  default?: unknown;
  enum?: (string | number)[];
  const?: string | number;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  anyOf?: FieldSchema[];
  oneOf?: FieldSchema[];
}
export interface FormSchema {
  properties?: Record<string, FieldSchema>;
  required?: string[];
}
export interface OpenApiDocument {
  components: { schemas: Record<string, FormSchema> };
}

export interface V2Api {
  logService: LogServiceApi;
  /** Committed incoming synchronization notices for refreshing open screens. */
  changes: ChangeStreamApi;
  resources: Record<ResourceKey, ResourceApi>;
  auth: {
    me(signal?: AbortSignal): Promise<UserInfo>;
    login: Write<
      { username: string; password: string },
      { user_info: UserInfo }
    >;
    logout: Write<void, { logged_out: boolean }>;
  };
  draw: {
    candidates(
      params: DataTableRequest,
      signal?: AbortSignal,
    ): Promise<Page<DrawCandidate>>;
    bracket(id: string, signal?: AbortSignal): Promise<DrawBracket>;
    groups(
      params: DataTableRequest,
      signal?: AbortSignal,
    ): Promise<Page<DrawGroupSummary>>;
    placements(
      weightId: string,
      params: DataTableRequest,
      signal?: AbortSignal,
    ): Promise<Page<DrawModel>>;
    save: Write<DrawGroupInput, DrawGroupResult>;
    saveBatch: Write<DrawBatchInput, DrawGroupResult[]>;
  };
  scheduleGeneration: {
    preview(input: ScheduleGenerationInput): Promise<SchedulePlan>;
    save: Write<ScheduleGenerationInput & { fingerprint: string }, SchedulePlan>;
  };
  bulkDateSession: Write<BulkDateSession & { eventId: string }, { updated: number }>;
  finishMatch: Write<FinishMatchRequest, Pick<MatchScheduleModel, "id" | "status" | "winner" | "next_match_schedule_id" | "next_corner">>;
  startMatch: Write<StartMatchInput, { id: string; finished_ids: string[] }>;
  bulkAssignment: Write<BulkScheduleAssignment & { eventId: string }, BulkScheduleAssignment>;
  assignment: Write<
    ScheduleAssignment & { id: string },
    ScheduleAssignment & { id: string }
  >;
  openapi(signal?: AbortSignal): Promise<OpenApiDocument>;
  health(signal?: AbortSignal): Promise<{ ready: boolean; version: string }>;
}

export class V2ApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly requestId?: string;

  constructor(
    message: string,
    status?: number,
    code?: string,
    requestId?: string,
  ) {
    super(message);
    this.name = "V2ApiError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

export interface V2GlobalHelperResource {
  formatQualification(value: string): string;
  unixToDateTime(timestampMs: number): string;
  pick(obj: Record<string, unknown>, key: string): unknown | undefined;
  formatDate(dateStr: string): string;
}
