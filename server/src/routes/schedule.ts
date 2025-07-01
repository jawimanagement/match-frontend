import { Router } from "express";
import middleware from "../config/middleware";
import scheduleController from "../controllers/schedule.controller";

const scheduleRoutes = Router();

const path = "/schedule/";

const battlePath = path + "battle/";
const poolPath = path + "pool/";
const allPath = path + "all/"

scheduleRoutes.use(middleware.verifyToken);
scheduleRoutes.post(battlePath + "list", scheduleController.battle.list);
scheduleRoutes.post(battlePath + "save", scheduleController.battle.save);
scheduleRoutes.post(battlePath + "set-winner", scheduleController.battle.setWinner);

// all path
scheduleRoutes.post(allPath + "list", scheduleController.all.list);
scheduleRoutes.post(allPath + "info", scheduleController.all.info);
scheduleRoutes.post(allPath + "delete", scheduleController.all.remove);
scheduleRoutes.post(allPath + "edit-properties", scheduleController.all.editProperties);
scheduleRoutes.post(allPath + "move-ordering", scheduleController.all.moveOrdering);

// pool path
scheduleRoutes.post(poolPath + "list", scheduleController.pool.list);
scheduleRoutes.post(poolPath + "save", scheduleController.pool.save);


export default scheduleRoutes;