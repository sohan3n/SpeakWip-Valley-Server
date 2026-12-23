import { Router } from "express";
import {
  getAdminStats,
  getInstructorStats,
  getStudentStats,
} from "../controllers/dashboardController.js";
import { verifyRole, verifyToken } from "../middleware/auth.js";

const router = Router();

router.get("/student", verifyToken, getStudentStats);
router.get(
  "/instructor",
  verifyToken,
  verifyRole("instructor", "admin"),
  getInstructorStats
);
router.get("/admin", verifyToken, verifyRole("admin"), getAdminStats);

export default router;