import express from "express";
import { verifyToken, verifyToolsAccess } from "../middleware/auth.js";
import {
  getStories,
  getStoryById,
  generateStory,
  submitQuiz,
  translateSelection,
  deleteStory,
} from "../controllers/storyController.js";

const router = express.Router();

router.use(verifyToken, verifyToolsAccess);

router.get("/", getStories);
router.post("/generate", generateStory);
router.post("/translate-selection", translateSelection);
router.get("/:id", getStoryById);
router.post("/:id/quiz", submitQuiz);
router.delete("/:id", deleteStory);

export default router;