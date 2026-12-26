import express from "express";
import * as homeController from "./home.controller.js";
import { optionalProtect } from "../auth/auth.middleware.js";

const router = express.Router();

router.get("/", optionalProtect, homeController.getHomeData);

export default router;
