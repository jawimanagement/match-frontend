import { ApiError } from "../../domain/v2/contracts";

/** Translate storage errors into stable client responses without exposing SQL or connection details. */
export function databaseError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  const code = (error as { code?: string })?.code;
  if (code === "54000")
    return new ApiError(409, "SYNC_TRANSACTION_TOO_LARGE", "This change is too large to synchronize as one update (over 4,096 record changes). Select fewer pools or records and try again.");
  if (code === "42704")
    return new ApiError(409, "SYNC_OWNER_NOT_ASSIGNED", "This event or the shared catalog has no planning owner yet. Assign it under Log Service → Ownership.");
  if (code === "42501")
    return new ApiError(403, "WRITE_AUTHORITY_DENIED", "This installation is not authorized to change these fields. Check the event and arena ownership.");
  if (code === "23505" && (error as { constraint?: string }).constraint === "match_schedule_pool_number_key")
    return new ApiError(409, "SCHEDULE_CONFLICT", "This schedule number already exists for the same event, weight, pool and schedule type.");
  if (code === "23505")
    return new ApiError(
      409,
      "DUPLICATE",
      "A record with this unique value already exists",
    );
  if (code === "23503" || code === "23001")
    return new ApiError(
      409,
      "REFERENCE_CONFLICT",
      "A related record is missing or this record is still referenced",
    );
  if (["22P02", "22003", "23502", "23514"].includes(code ?? ""))
    return new ApiError(400, "INVALID_DATA", "Invalid field or filter value");
  return new ApiError(
    503,
    "STORAGE_UNAVAILABLE",
    "The operation could not be completed; try again later",
  );
}
