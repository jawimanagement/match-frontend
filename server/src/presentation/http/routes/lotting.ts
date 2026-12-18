import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies, path = "/lotting/") {
    const middleware = dependencies.middleware;
    const lottingController = dependencies.controllers.lotting;
    const lottingRoutes = Router();
    const battlePath = path + "battle/";
    const poolPath = path + "pool/";
    lottingRoutes.use(middleware.verifyToken);
    // battle
    lottingRoutes.post(battlePath + "list", lottingController.battle.list);
    lottingRoutes.post(battlePath + "save", lottingController.battle.save);
    lottingRoutes.post(battlePath + "delete", lottingController.battle.remove);
    lottingRoutes.post(battlePath + "list-by-undian", lottingController.battle.listByUndian);
    // pool
    lottingRoutes.post(poolPath + "list", lottingController.pool.list);
    lottingRoutes.post(poolPath + "save", lottingController.pool.save);
    lottingRoutes.post(poolPath + "delete", lottingController.pool.remove);
    lottingRoutes.post(poolPath + "list-by-undian", lottingController.pool.listByUndian);
    return lottingRoutes;
}
