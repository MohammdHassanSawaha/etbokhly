import express from "express";

import * as followController from "./follow.controller.js";
import { protect } from "../auth/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.get("/following", followController.getMyFollowing);

router.post("/:chefId", followController.addFollow);

router.delete("/:chefId", followController.removeFollow);

export default router;
