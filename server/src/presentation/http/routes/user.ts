import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const middleware = dependencies.middleware;
    const userControllers = dependencies.controllers.user;
    const userRoutes = Router();
    userRoutes.use(middleware.verifyToken);
    userRoutes.get('/user/all', userControllers.getAllUsers);
    userRoutes.get('/user/dashboard', userControllers.dataDashboard);
    return userRoutes;
}
