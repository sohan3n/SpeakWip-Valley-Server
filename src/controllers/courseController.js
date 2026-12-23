import mongoose from "mongoose";
import { Course } from "../models/Course.js";

function makeSlug(title) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

// GET /api/courses?search=&level=&category=&sort=&page=&limit=
export async function getCourses(req, res, next) {
  try {
    const search = String(req.query.search || "").trim();
    const level = String(req.query.level || "").trim();
    const category = String(req.query.category || "").trim();
    const sort = String(req.query.sort || "newest").trim();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 6));
    const includeUnpublished =
      req.query.includeUnpublished === "true" &&
      req.user &&
      (req.user.role === "admin" || req.user.role === "instructor");

    const filter = includeUnpublished ? {} : { isPublished: true };

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { title: regex },
        { description: regex },
        { syllabusTopics: regex },
      ];
    }

    if (level && level !== "all") {
      filter.level = level;
    }

    if (category && category !== "all") {
      filter.category = category;
    }

    let sortObj = { createdAt: -1 };
    if (sort === "price_asc") sortObj = { priceBDT: 1 };
    else if (sort === "price_desc") sortObj = { priceBDT: -1 };
    else if (sort === "popular") sortObj = { enrolledCount: -1, createdAt: -1 };

    const skip = (page - 1) * limit;

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .populate("instructorId", "name email avatar")
        .sort(sortObj)
        .skip(skip)
        .limit(limit),
      Course.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      courses,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/courses/:idOrSlug
export async function getCourseById(req, res, next) {
  try {
    const { id } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const query = isObjectId ? { _id: id } : { slug: id.toLowerCase() };

    const course = await Course.findOne(query).populate(
      "instructorId",
      "name email avatar"
    );

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found.",
      });
    }

    return res.status(200).json({
      success: true,
      course,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/courses (Instructor or Admin)
export async function createCourse(req, res, next) {
  try {
    const baseSlug = makeSlug(req.body.title);
    const existing = await Course.findOne({ slug: baseSlug });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const course = await Course.create({
      ...req.body,
      slug,
      instructorId: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Course created successfully.",
      course,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/courses/:id (Owner Instructor or Admin)
export async function updateCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid course ID." });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found." });
    }

    const isOwner = course.instructorId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own courses.",
      });
    }

    Object.assign(course, req.body);
    await course.save();

    return res.status(200).json({
      success: true,
      message: "Course updated successfully.",
      course,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/courses/:id (Owner Instructor or Admin)
export async function deleteCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid course ID." });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found." });
    }

    const isOwner = course.instructorId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own courses.",
      });
    }

    await course.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Course deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}