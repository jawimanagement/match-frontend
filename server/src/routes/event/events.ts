import { Router } from "express";
import eventsController from "../../controllers/event/event.controller";
import middleware from "../../config/middleware";

const eventsRoutes = Router();

const path = "/event/";

eventsRoutes.use(middleware.verifyToken);
eventsRoutes.get(path + "all", eventsController.all);
eventsRoutes.post(path + "list", eventsController.list);
eventsRoutes.post(path + "info", eventsController.info);
eventsRoutes.post(path + "update", eventsController.update);
eventsRoutes.post(path + "reset-data", eventsController.resetData);
eventsRoutes.post(path + "import-data", eventsController.importData);

export default eventsRoutes;
