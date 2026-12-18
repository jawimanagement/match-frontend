import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const genderController = dependencies.controllers.gender;
    const middleware = dependencies.middleware;
    const genderRoutes = Router();
    const path = "/gender/";
    genderRoutes.use(middleware.verifyToken);
    genderRoutes.get(path + "all", genderController.all);
    return genderRoutes;
}
