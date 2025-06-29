import { Router } from "express";
import middleware from "../config/middleware";
import medalRulesController from "../controllers/medalRules.controller";

const medalRulesRoutes = Router();

const path = "/medal-rules/";

medalRulesRoutes.use(middleware.verifyToken);
medalRulesRoutes.post(path + "save", medalRulesController.save);
medalRulesRoutes.post(path + "info", medalRulesController.info);

export default medalRulesRoutes;