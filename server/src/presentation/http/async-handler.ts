import type { Request, Response, NextFunction, RequestHandler } from "express";
import { sendError } from "./response";
import { getErrorMessage, HttpError } from "./errors";
type AsyncRouteHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void | Response>;
export function asyncHandler(
  fn: AsyncRouteHandler,
  exposeStringErrors = false,
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(fn(req, res, next)).catch((error: unknown) => {
      if (error instanceof HttpError) {
        sendError(res, error.message, error.statusCode);
        return;
      }
      sendError(
        res,
        error instanceof Error || exposeStringErrors
          ? getErrorMessage(error)
          : "An unknown error occurred",
      );
    });
  };
}
