import express from "express";

import { upload } from "../../utils/upload.js";
import * as chefController from "./chef.controller.js";
import * as followController from "../follow/follow.controller.js";
import * as authController from "../auth/auth.middleware.js";

const router = express.Router();

router.get("/profile/:id", authController.optionalProtect, chefController.getPublicChefProfile);
router.get(
  "/profile/:id/followers",
  authController.optionalProtect,
  followController.getChefFollowers,
);
router.get(
  "/profile/:id/following",
  authController.optionalProtect,
  followController.getChefFollowing,
);

router.use(authController.protect);

router.use(authController.restrictToChef);

router.post("/uploadphoto", upload.single("photo"), chefController.uploadMealPhoto);

router.post("/createmeal", chefController.requestMeal);
router.patch("/:id", chefController.updateMeal);
router.delete("/:id", chefController.deleteMeal);

router.get("/getcreatemealstatus", chefController.getMealRequestStatus);

export default router;
