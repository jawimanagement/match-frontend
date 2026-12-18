import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const golonganController = dependencies.controllers.golongan;
    const middleware = dependencies.middleware;
    const golonganRoutes = Router();
    const path = "/golongan/";
    golonganRoutes.use(middleware.verifyToken);
    golonganRoutes.get(path + "all", golonganController.all);
    return golonganRoutes;
}
