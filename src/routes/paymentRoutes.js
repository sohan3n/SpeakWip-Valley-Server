import { Router } from "express";
import { z } from "zod";
import {
  initiatePayment,
  sslCancel,
  sslFail,
  sslSuccess,
  verifyStripePayment,
} from "../controllers/paymentController.js";
import { verifyToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const initiateSchema = z.object({
  type: z.enum(["course", "tools_pass"]),
  courseId: z.string().optional(),
  paymentMethod: z.enum(["sslcommerz", "stripe"]),
});

const verifyStripeSchema = z.object({
  sessionId: z.string().min(1),
});

router.post(
  "/initiate",
  verifyToken,
  validateBody(initiateSchema),
  initiatePayment
);
router.post(
  "/stripe/verify",
  verifyToken,
  validateBody(verifyStripeSchema),
  verifyStripePayment
);
router.post("/ssl/success", sslSuccess);
router.post("/ssl/fail", sslFail);
router.post("/ssl/cancel", sslCancel);
router.post("/ssl/ipn", sslSuccess);

export default router;