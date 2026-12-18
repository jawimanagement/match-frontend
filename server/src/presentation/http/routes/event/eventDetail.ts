import { Router } from "express";
import type { HttpDependencies } from "../../dependencies";
export default function createRoutes(dependencies: HttpDependencies, path = "/event/detail/") {
    const middleware = dependencies.middleware;
    const eventDetailController = dependencies.controllers.eventDetail;
    const eventDetailRouter = Router();
    eventDetailRouter.use(middleware.verifyToken);
    eventDetailRouter.post(path + "list", eventDetailController.list);
    eventDetailRouter.get(path + "all", eventDetailController.all);
    eventDetailRouter.post(path + "edit-properties", eventDetailController.editProperties);
    return eventDetailRouter;
}
