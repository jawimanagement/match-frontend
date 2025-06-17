import { Router } from "express";
import kelasController from "../controllers/kelas.controller";
import middleware from "../config/middleware";

const kelasRoutes = Router();

const path = "/kelas/";

kelasRoutes.use(middleware.verifyToken);
kelasRoutes.get(path + "all", kelasController.all);

export default kelasRoutes;