import express from "express";

import { addTagToMeal, removeTagFromMeal, getMealTags } from "./mealTag.controller.js";

import * as authController from "../auth/auth.middleware.js";

const router = express.Router();

router.use(authController.protect);

router.get("/:mealId", getMealTags);

router.post("/:mealId/tags/:tagId", addTagToMeal);

router.delete("/:mealId/tags/:tagId", removeTagFromMeal);

export default router;
