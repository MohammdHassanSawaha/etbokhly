import express from "express";

import * as mealController from "./meal.controller.js";

import { optionalProtect } from "../auth/auth.middleware.js";

const router = express.Router();

router.route("/").get(optionalProtect, mealController.getAllMeals);
router.route("/tags").get(optionalProtect, mealController.getMealTags);
router.route("/:id").get(optionalProtect, mealController.getMeal);

export default router;
