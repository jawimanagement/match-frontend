import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const middleware = dependencies.middleware;
    const mvpController = dependencies.controllers.mvp;
    const mvpRoutes = Router();
    const path = "/mvp/";
    mvpRoutes.use(middleware.verifyToken);
    mvpRoutes.post(path + "list", mvpController.list);
    return mvpRoutes;
}
