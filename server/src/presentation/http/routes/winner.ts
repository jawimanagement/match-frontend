import { Router } from "express";
import type { HttpDependencies } from "../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const middleware = dependencies.middleware;
    const winnerController = dependencies.controllers.winner;
    const winnerRouter = Router();
    const path = "/winner/";
    winnerRouter.use(middleware.verifyToken);
    winnerRouter.post(path + "list", winnerController.list);
    winnerRouter.post(path + "list-medals", winnerController.listMedals);
    return winnerRouter;
}
