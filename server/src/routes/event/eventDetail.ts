import { Router } from "express";
import middleware from "../../config/middleware";
import eventDetailController from "../../controllers/event/detail.controller";

const eventDetailRouter = Router();

const path = "/event/detail/";

eventDetailRouter.use(middleware.verifyToken);
eventDetailRouter.post(path + "list", eventDetailController.list);
eventDetailRouter.get(path + "all", eventDetailController.all);
eventDetailRouter.post(path + "edit-properties", eventDetailController.editPorperties);

export default eventDetailRouter;