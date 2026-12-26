import { Router } from "express";
import { protect, restrictToAdmin } from "../auth/auth.middleware.js";
import * as tags from "./tag.controller.js";

const router = Router();

router.use(protect);
router.get("/", tags.getAllTags);
router.get("/:id", tags.getTag);

router.use(restrictToAdmin);
router.post("/", tags.createTag);
router.patch("/:id", tags.updateTag);
router.delete("/:id", tags.deleteTag);

export default router;
