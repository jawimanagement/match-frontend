export function toError(error: unknown, fallback = "Request failed"): Error {
  if (error instanceof Error) {
    return error;
  }
  if (typeof error === "string") {
    return new Error(error);
  }
  return new Error(fallback);
}
