import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const kelasController = dependencies.controllers.kelas;
    const middleware = dependencies.middleware;
    const kelasRoutes = Router();
    const path = "/kelas/";
    kelasRoutes.use(middleware.verifyToken);
    kelasRoutes.get(path + "all", kelasController.all);
    return kelasRoutes;
}
