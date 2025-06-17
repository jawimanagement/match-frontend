import { Router } from "express";
import kategoriController from "../controllers/kategori.controller";
import middleware from "../config/middleware";

const kategoriRoutes = Router();

const path = "/kategori/";

kategoriRoutes.use(middleware.verifyToken);
kategoriRoutes.get(path + "all", kategoriController.all);

export default kategoriRoutes;