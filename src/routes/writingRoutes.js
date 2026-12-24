import express from "express";
import { verifyToken, verifyToolsAccess } from "../middleware/auth.js";
import {
  getWritingEntries,
  evaluateWriting,
  deleteWritingEntry,
} from "../controllers/writingController.js";

const router = express.Router();

router.use(verifyToken, verifyToolsAccess);

router.get("/", getWritingEntries);
router.post("/evaluate", evaluateWriting);
router.delete("/:id", deleteWritingEntry);

export default router;