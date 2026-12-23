import { Router } from "express";
import { z } from "zod";
import {
  createResource,
  deleteResource,
  getResources,
  updateResource,
} from "../controllers/resourceController.js";
import { verifyRole, verifyToken } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const resourceSchema = z.object({
  title: z.string().trim().min(2).max(120),
  type: z.enum(["youtube", "podcast", "article"]),
  creatorName: z.string().trim().min(2).max(100),
  url: z.string().trim().url("Enter a valid URL"),
  cefrLevels: z
    .array(z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]))
    .min(1)
    .default(["A1", "A2", "B1"]),
  description: z.string().trim().min(5).max(500),
  thumbnailUrl: z.string().trim().optional().default(""),
});

router.get("/", getResources);
router.post(
  "/",
  verifyToken,
  verifyRole("instructor", "admin"),
  validateBody(resourceSchema),
  createResource
);
router.patch(
  "/:id",
  verifyToken,
  verifyRole("instructor", "admin"),
  validateBody(resourceSchema.partial()),
  updateResource
);
router.delete(
  "/:id",
  verifyToken,
  verifyRole("instructor", "admin"),
  deleteResource
);

export default router;