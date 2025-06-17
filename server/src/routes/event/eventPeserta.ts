import { Router } from "express";
import eventPesertaControllers from "../../controllers/event/peserta.controller";
import middleware from "../../config/middleware";

const eventPesertaRoutes = Router();

const path = "/event/peserta/";

eventPesertaRoutes.use(middleware.verifyToken);
eventPesertaRoutes.post(path + "list", eventPesertaControllers.getListPeserta);
eventPesertaRoutes.post(path + "info", eventPesertaControllers.infoPeserta);
eventPesertaRoutes.post(path + "save", eventPesertaControllers.save);
eventPesertaRoutes.post(path + "delete", eventPesertaControllers.remove);

export default eventPesertaRoutes;
