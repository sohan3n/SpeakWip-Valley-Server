import { Router } from "express";
import { z } from "zod";
import {
  getAllUsers,
  toggleUserBlock,
  updateProfile,
  updateUserRole,
  updateUserToolsAccess,
} from "../controllers/userController.js";
import { verifyRole, verifyToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  avatar: z.string().trim().optional(),
});

const roleSchema = z.object({
  role: z.enum(["student", "instructor", "admin"]),
});

const blockSchema = z.object({
  isBlocked: z.boolean(),
});

const toolsAccessSchema = z.object({
  hasToolsAccess: z.boolean(),
  cohortNote: z.string().trim().max(100).optional(),
});

router.patch("/profile", verifyToken, validateBody(profileSchema), updateProfile);
router.get("/", verifyToken, verifyRole("admin"), getAllUsers);
router.patch(
  "/:id/role",
  verifyToken,
  verifyRole("admin"),
  validateBody(roleSchema),
  updateUserRole
);
router.patch(
  "/:id/block",
  verifyToken,
  verifyRole("admin"),
  validateBody(blockSchema),
  toggleUserBlock
);
router.patch(
  "/:id/tools-access",
  verifyToken,
  verifyRole("admin"),
  validateBody(toolsAccessSchema),
  updateUserToolsAccess
);

export default router;