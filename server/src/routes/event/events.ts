import { Router } from "express";
import eventsController from "../../controllers/event/event.controller";
import middleware from "../../config/middleware";

const eventsRoutes = Router();

const path = "/event/";

eventsRoutes.use(middleware.verifyToken);
eventsRoutes.get(path + "all", eventsController.listEvent);

export default eventsRoutes;
