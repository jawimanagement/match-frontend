import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const middleware = dependencies.middleware;
    const medalRulesController = dependencies.controllers.medalRules;
    const medalRulesRoutes = Router();
    const path = "/medal-rules/";
    medalRulesRoutes.use(middleware.verifyToken);
    medalRulesRoutes.post(path + "save", medalRulesController.save);
    medalRulesRoutes.post(path + "info", medalRulesController.info);
    return medalRulesRoutes;
}
