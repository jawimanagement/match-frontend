import { Router } from "express";
import golonganController from "../controllers/golongan.controller";
import middleware from "../config/middleware";

const golonganRoutes = Router();

const path = "/golongan/";

golonganRoutes.use(middleware.verifyToken);
golonganRoutes.get(path + "all", golonganController.all);

export default golonganRoutes;