import { Router } from "express";
import middleware from "../config/middleware";
import userControllers from "../controllers/user.controller";

const userRoutes = Router();

userRoutes.use(middleware.verifyToken);
userRoutes.get('/user/all', userControllers.getAllUsers)
// .use(middleware.veryfyToken);

export default userRoutes;