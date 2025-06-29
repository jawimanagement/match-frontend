import { Router } from "express";
import middleware from "../config/middleware";
import winnerController from "../controllers/winner.controller";

const winnerRouter = Router();

const path = "/winner/";

winnerRouter.use(middleware.verifyToken);
winnerRouter.post(path + "list", winnerController.list);
winnerRouter.post(path + "list-medals", winnerController.listMedals);

export default winnerRouter;