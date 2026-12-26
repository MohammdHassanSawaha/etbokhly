import { Router } from "express";
import { protect, restrictToAdmin } from "../auth/auth.middleware.js";
import { upload } from "../../utils/upload.js";
import * as users from "./user.controller.js";

const router = Router();

router.use(protect);
router.get(["/me", "/profile"], users.getMe);
router.get("/chefrequeststatus", users.getChefRequestStatus);
router.post("/requestchef", users.requestChef);
router.post("/avatar", upload.single("file"), users.uploadAvatar);
router.get("/", restrictToAdmin, users.getAllUsers);
router
  .route("/:id")
  .get(users.getUser)
  .patch(users.updateUser)
  .delete(restrictToAdmin, users.deleteUser);

export default router;
