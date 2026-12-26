import { Router } from "express";
import * as auth from "./auth.controller.js";
import { protect } from "./auth.middleware.js";

const router = Router();

router.post("/signup", auth.signup);
router.post("/login", auth.login);
router.post("/forgetpassword", auth.forgetPassword);
router.patch("/resetpassword/:token", auth.resetPassword);
router.patch("/updatepassword", protect, auth.updatePassword);
router.get("/logout", protect, auth.logout);

export default router;
