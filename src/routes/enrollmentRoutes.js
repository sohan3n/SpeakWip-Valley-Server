import { Router } from "express";
import { z } from "zod";
import {
  getAllEnrollments,
  getInstructorEnrollments,
  getMyEnrollments,
  updateEnrollmentStatus,
} from "../controllers/enrollmentController.js";
import { verifyRole, verifyToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const statusSchema = z.object({
  status: z.enum(["approved", "completed", "cancelled"]),
});

router.get("/my", verifyToken, getMyEnrollments);
router.get(
  "/instructor",
  verifyToken,
  verifyRole("instructor", "admin"),
  getInstructorEnrollments
);
router.get("/all", verifyToken, verifyRole("admin"), getAllEnrollments);
router.patch(
  "/:id/status",
  verifyToken,
  verifyRole("instructor", "admin"),
  validateBody(statusSchema),
  updateEnrollmentStatus
);

export default router;