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
scheduleRoutes.post(battlePath + "info", scheduleController.battle.info);
scheduleRoutes.post(battlePath + "delete", scheduleController.battle.remove);
scheduleRoutes.post(battlePath + "set-winner", scheduleController.battle.setWinner);
scheduleRoutes.post(battlePath + "edit-properties", scheduleController.battle.editProperties);
scheduleRoutes.post(battlePath + "move-ordering", scheduleController.battle.moveOrdering);

// all path
scheduleRoutes.post(allPath + "list", scheduleController.all.list);


export default scheduleRoutes;