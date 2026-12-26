import express from "express";
import * as authController from "../auth/auth.middleware.js";
import * as adminController from "./admin.controller.js";

const router = express.Router();

router.use(authController.protect);
router.use(authController.restrictToAdmin);
router.get("/chefs", adminController.getChefRequests);
router.patch("/chefs/:id/approve", adminController.approveChefRequest);
router.patch("/chefs/:id/reject", adminController.rejectChefRequest);
router.get("/meals", adminController.getAllMealRequests);
router.patch("/meals/:id/approve", adminController.approveMeal);
router.patch("/meals/:id/reject", adminController.rejectMeal);

export default router;
