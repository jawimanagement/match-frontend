import { Router } from "express";
import middleware from "../config/middleware";
import lottingController from "../controllers/lotting.controller";

const lottingRoutes = Router();

const path = "/lotting/";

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

export default lottingRoutes;

