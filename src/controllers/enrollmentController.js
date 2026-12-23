import mongoose from "mongoose";
import { Course } from "../models/Course.js";
import { Enrollment } from "../models/Enrollment.js";

// GET /api/enrollments/my (Student history)
export async function getMyEnrollments(req, res, next) {
  try {
    const enrollments = await Enrollment.find({ studentId: req.user._id })
      .populate("courseId", "title slug level category scheduleNote")
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, enrollments });
  } catch (error) {
    next(error);
  }
}

// GET /api/enrollments/instructor (Enrollments for instructor's own courses)
export async function getInstructorEnrollments(req, res, next) {
  try {
    const myCourses = await Course.find({ instructorId: req.user._id }).select(
      "_id"
    );
    const courseIds = myCourses.map((c) => c._id);

    const enrollments = await Enrollment.find({
      type: "course",
      courseId: { $in: courseIds },
    })
      .populate("studentId", "name email avatar")
      .populate("courseId", "title level")
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, enrollments });
  } catch (error) {
    next(error);
  }
}

// GET /api/enrollments/all (Admin full payments ledger)
export async function getAllEnrollments(req, res, next) {
  try {
    const enrollments = await Enrollment.find()
      .populate("studentId", "name email")
      .populate("courseId", "title level")
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, enrollments });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/enrollments/:id/status (Instructor own course or Admin)
export async function updateEnrollmentStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid enrollment ID." });
    }

    const enrollment = await Enrollment.findById(id).populate("courseId");
    if (!enrollment) {
      return res
        .status(404)
        .json({ success: false, message: "Enrollment not found." });
    }

    if (req.user.role === "instructor") {
      const ownsCourse =
        enrollment.courseId &&
        enrollment.courseId.instructorId?.toString() ===
          req.user._id.toString();
      if (!ownsCourse) {
        return res.status(403).json({
          success: false,
          message: "You can only manage enrollments for your own courses.",
        });
      }
    }

    enrollment.status = status;
    await enrollment.save();

    return res.status(200).json({
      success: true,
      message: `Enrollment updated to ${status}.`,
      enrollment,
    });
  } catch (error) {
    next(error);
  }
}