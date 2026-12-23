import { Router } from "express";
import { z } from "zod";
import {
  createAccessCode,
  getAccessCodes,
  redeemAccessCode,
  toggleAccessCode,
} from "../controllers/accessCodeController.js";
import { verifyRole, verifyToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const createSchema = z.object({
  code: z.string().trim().min(4).max(30).optional(),
  batchLabel: z.string().trim().min(2).max(80),
  maxUses: z.coerce.number().int().min(1).max(500).default(30),
  expiresAt: z.string().optional().nullable(),
});

const toggleSchema = z.object({
  isActive: z.boolean(),
});

const redeemSchema = z.object({
  code: z.string().trim().min(4, "Enter a valid cohort code"),
});

router.get("/", verifyToken, verifyRole("admin"), getAccessCodes);
router.post(
  "/",
  verifyToken,
  verifyRole("admin"),
  validateBody(createSchema),
  createAccessCode
);
router.patch(
  "/:id",
  verifyToken,
  verifyRole("admin"),
  validateBody(toggleSchema),
  toggleAccessCode
);
router.post("/redeem", verifyToken, validateBody(redeemSchema), redeemAccessCode);

export default router;