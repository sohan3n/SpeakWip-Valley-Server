import { Router } from "express";
import { z } from "zod";
import {
  getMe,
  googleLogin,
  login,
  logout,
  register,
  verifyEmail,
} from "../controllers/authController.js";
import { verifyToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const googleSchema = z.object({
  idToken: z.string().min(1, "Google ID token is required"),
});

router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);
router.post("/google", validateBody(googleSchema), googleLogin);
router.get("/verify-email/:token", verifyEmail);
router.post("/logout", logout);
router.get("/me", verifyToken, getMe);

export default router;