import { Router } from "express";
import middleware from "../config/middleware";
import mvpController from "../controllers/mvp.controller";

const mvpRoutes = Router();

const path = "/mvp/";

mvpRoutes.use(middleware.verifyToken);
mvpRoutes.post(path + "list", mvpController.list);

export default mvpRoutes;