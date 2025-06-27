import { Router } from "express";
import middleware from "../config/middleware";
import scheduleController from "../controllers/schedule.controller";

const scheduleRoutes = Router();

const path = "/schedule/";

const battlePath = path + "battle/";
const poolPath = path + "pool/";

scheduleRoutes.use(middleware.verifyToken);
scheduleRoutes.post(battlePath + "list", scheduleController.battle.list);
scheduleRoutes.post(battlePath + "save", scheduleController.battle.save);

export default scheduleRoutes;