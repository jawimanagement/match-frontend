import { Router } from "express";
import middleware from "../config/middleware";
import userControllers from "../controllers/user.controller";

const userRoutes = Router();

userRoutes.use(middleware.veryfyToken);
userRoutes.get('/user/all', userControllers.getAllUsers);

export default userRoutes;