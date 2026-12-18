import type { SuccessResponse as EntitySuccessResponse, ErrorResponse as EntityErrorResponse } from "@musthida/scoring-entities";

// Legacy endpoints omit code. Default any is retained for unmigrated screens.
export type SuccessResponse = Pick<EntitySuccessResponse, "success" | "message">;
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Existing joined responses are tracked in TODOS.md.
export type DataResponse<T = any> = Pick<EntitySuccessResponse<T>, "success" | "message" | "data">;
export type ErrorResponse = Pick<EntityErrorResponse, "success" | "message">;
