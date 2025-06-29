import { Router } from "express";
import eventKontingenControllers from "../../controllers/event/kontingen.controller";
import middleware from "../../config/middleware";

const eventKontingenRoutes = Router();

const path = "/event/kontingen/";

eventKontingenRoutes.use(middleware.verifyToken);
eventKontingenRoutes.post(path + "list", eventKontingenControllers.getListKontingen);
eventKontingenRoutes.post(path + "save", eventKontingenControllers.saveKontingen);
eventKontingenRoutes.post(path + "delete", eventKontingenControllers.deleteKontingen);
eventKontingenRoutes.post(path + "get-by-event", eventKontingenControllers.getKontingenByEvent);
eventKontingenRoutes.post(path + "update-status", eventKontingenControllers.updateStatus);

export default eventKontingenRoutes;
