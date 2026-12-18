import { Router } from "express";
import type { HttpDependencies } from "../../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
  const eventsController = dependencies.controllers.events;
  const middleware = dependencies.middleware;
  const eventsRoutes = Router();
  const path = "/event/";
  eventsRoutes.use(middleware.verifyToken);
  eventsRoutes.get(path + "all", eventsController.all);
  eventsRoutes.post(path + "list", eventsController.list);
  eventsRoutes.post(path + "info", eventsController.info);
  eventsRoutes.post(path + "update", eventsController.update);
  eventsRoutes.post(path + "reset-data", eventsController.resetData);
  eventsRoutes.post(path + "import-data", eventsController.importData);
  return eventsRoutes;
}
