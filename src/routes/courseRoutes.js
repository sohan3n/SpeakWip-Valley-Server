import { Router } from "express";
import { z } from "zod";
import {
  createCourse,
  deleteCourse,
  getCourseById,
  getCourses,
  updateCourse,
} from "../controllers/courseController.js";
import { verifyRole, verifyToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const courseSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
  level: z.enum(["A1-A2", "B1-C2", "All"]),
  category: z.enum(["foundation", "core", "workshop"]),
  priceBDT: z.coerce.number().min(0),
  priceUSD: z.coerce.number().min(0),
  seatLimit: z.coerce.number().int().min(1).default(30),
  thumbnailUrl: z.string().trim().optional().default(""),
  syllabusTopics: z.array(z.string().trim().min(1)).optional().default([]),
  scheduleNote: z.string().trim().optional(),
  isPublished: z.boolean().optional(),
});

const updateCourseSchema = courseSchema.partial();

router.get("/", getCourses);
router.get("/:id", getCourseById);
router.post(
  "/",
  verifyToken,
  verifyRole("instructor", "admin"),
  validateBody(courseSchema),
  createCourse
);
router.patch(
  "/:id",
  verifyToken,
  verifyRole("instructor", "admin"),
  validateBody(updateCourseSchema),
  updateCourse
);
router.delete(
  "/:id",
  verifyToken,
  verifyRole("instructor", "admin"),
  deleteCourse
);

export default router;