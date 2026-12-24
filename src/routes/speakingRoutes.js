import express from "express";
import { verifyToken, verifyToolsAccess } from "../middleware/auth.js";
import { chatWithSpeakingTutor } from "../controllers/speakingController.js";

const router = express.Router();

router.use(verifyToken, verifyToolsAccess);
router.post("/chat", chatWithSpeakingTutor);

export default router;