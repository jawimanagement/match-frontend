import { Router } from "express";
import genderController from "../controllers/gender.controller";
import middleware from "../config/middleware";

const genderRoutes = Router();

const path = "/gender/";

genderRoutes.use(middleware.verifyToken);
genderRoutes.get(path + "all", genderController.all);

export default genderRoutes;