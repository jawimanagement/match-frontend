import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const authController = dependencies.controllers.auth;
    const middleware = dependencies.middleware;
    const authRoutes = Router();
    const path = "/auth/";
    authRoutes.post(path + "login", authController.login);
    authRoutes.use(middleware.verifyToken);
    authRoutes.post(path + "logout", authController.logout);
    authRoutes.post(path + "online-user", authController.onlineUser);
    authRoutes.post(path + "terminate-session", authController.terminateSession);
    return authRoutes;
}
