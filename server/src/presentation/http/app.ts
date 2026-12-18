import express, { type Router } from "express";
import cors from "cors";
import { corsOptions } from "./config/cors";
import createRouter from "./routes";
import { sendError } from "./response";
import type { HttpDependencies } from "./dependencies";
export function createHttpApp(
  dependencies: HttpDependencies,
  v2Router?: Router,
) {
  const app = express();
  if (v2Router) app.use("/v2", v2Router);
  app.use(cors(corsOptions));
  app.use(express.json());
  app.use("/api", createRouter(dependencies));
  app.use((_req, res) => {
    sendError(res, "Page not found", 404);
  });
  return app;
}
