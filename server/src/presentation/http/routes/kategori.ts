import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const kategoriController = dependencies.controllers.kategori;
    const middleware = dependencies.middleware;
    const kategoriRoutes = Router();
    const path = "/kategori/";
    kategoriRoutes.use(middleware.verifyToken);
    kategoriRoutes.get(path + "all", kategoriController.all);
    return kategoriRoutes;
}
