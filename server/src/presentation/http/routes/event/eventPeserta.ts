import { Router } from "express";
import type { HttpDependencies } from "../../dependencies";
export default function createRoutes(dependencies: HttpDependencies) {
    const eventPesertaControllers = dependencies.controllers.eventPeserta;
    const middleware = dependencies.middleware;
    const eventPesertaRoutes = Router();
    const path = "/event/peserta/";
    eventPesertaRoutes.use(middleware.verifyToken);
    eventPesertaRoutes.post(path + "list", eventPesertaControllers.getListPeserta);
    eventPesertaRoutes.post(path + "info", eventPesertaControllers.infoPeserta);
    eventPesertaRoutes.post(path + "save", eventPesertaControllers.save);
    eventPesertaRoutes.post(path + "delete", eventPesertaControllers.remove);
    eventPesertaRoutes.post(path + "update-group-id", eventPesertaControllers.updateGroupID);
    eventPesertaRoutes.post(path + "get-team-members", eventPesertaControllers.getTeamMembers);
    eventPesertaRoutes.post(path + "save-team-members", eventPesertaControllers.saveTeamMembers);
    eventPesertaRoutes.post(path + "get-by-detail", eventPesertaControllers.getByDetail);
    eventPesertaRoutes.post(path + "update-status", eventPesertaControllers.updateStatus);
    return eventPesertaRoutes;
}
