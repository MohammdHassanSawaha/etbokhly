import express from "express";

import * as likeController from "./like.controller.js";
import { protect } from "../auth/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.get("/", likeController.getMyLikes);

router.post("/:mealId", likeController.addLike);

router.delete("/:mealId", likeController.removeLike);

export default router;
