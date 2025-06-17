import { Router } from "express";
import authController from "../controllers/auth.controller";
import middleware from "../config/middleware";

const authRoutes = Router();

const path = "/auth/";

authRoutes.post(path + "login", authController.login);
authRoutes.use(middleware.verifyToken);
authRoutes.post(path + "logout", authController.logout);
authRoutes.post(path + "online-user", authController.onlineUser);
authRoutes.post(path + "terminate-session", authController.terminateSession);

export default authRoutes;