import { Router } from "express";
import type { HttpDependencies } from "../../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const eventKontingenControllers = dependencies.controllers.eventKontingen;
    const middleware = dependencies.middleware;
    const eventKontingenRoutes = Router();
    const path = "/event/kontingen/";
    eventKontingenRoutes.use(middleware.verifyToken);
    eventKontingenRoutes.post(path + "list", eventKontingenControllers.getListKontingen);
    eventKontingenRoutes.post(path + "save", eventKontingenControllers.saveKontingen);
    eventKontingenRoutes.post(path + "delete", eventKontingenControllers.deleteKontingen);
    eventKontingenRoutes.post(path + "get-by-event", eventKontingenControllers.getKontingenByEvent);
    eventKontingenRoutes.post(path + "update-status", eventKontingenControllers.updateStatus);
    return eventKontingenRoutes;
}
