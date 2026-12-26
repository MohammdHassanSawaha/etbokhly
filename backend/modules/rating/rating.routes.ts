import express from "express";

import * as ratingController from "./rating.controller.js";
import { protect } from "../auth/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.put("/chef/:chefId", ratingController.setChefRating);

router.delete("/chef/:chefId", ratingController.deleteChefRating);

export default router;
