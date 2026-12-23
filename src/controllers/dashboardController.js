import { AccessCode } from "../models/AccessCode.js";
import { Course } from "../models/Course.js";
import { Enrollment } from "../models/Enrollment.js";
import { Resource } from "../models/Resource.js";
import { User } from "../models/User.js";

// GET /api/dashboard/student
export async function getStudentStats(req, res, next) {
  try {
    const enrollments = await Enrollment.find({ studentId: req.user._id })
      .populate("courseId", "title slug level category scheduleNote")
      .sort({ createdAt: -1 });

    const activeCourses = enrollments.filter(
      (e) =>
        e.type === "course" &&
        ["paid", "approved", "completed"].includes(e.status)
    ).length;

    const totalPaidBDT = enrollments
      .filter((e) => e.paymentStatus === "paid" && e.currency === "BDT")
      .reduce((sum, e) => sum + e.amount, 0);

    const totalPaidUSD = enrollments
      .filter((e) => e.paymentStatus === "paid" && e.currency === "USD")
      .reduce((sum, e) => sum + e.amount, 0);

    return res.status(200).json({
      success: true,
      stats: {
        activeCourses,
        totalEnrollments: enrollments.length,
        hasToolsAccess: req.user.hasToolsAccess,
        accessSource: req.user.accessSource,
        totalPaidBDT,
        totalPaidUSD,
      },
      recentEnrollments: enrollments.slice(0, 5),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/dashboard/instructor
export async function getInstructorStats(req, res, next) {
  try {
    const filter =
      req.user.role === "admin" ? {} : { instructorId: req.user._id };

    const courses = await Course.find(filter).sort({ createdAt: -1 });
    const courseIds = courses.map((c) => c._id);

    const [enrollments, resourceCount] = await Promise.all([
      Enrollment.find({ type: "course", courseId: { $in: courseIds } })
        .populate("studentId", "name email avatar")
        .populate("courseId", "title level")
        .sort({ createdAt: -1 }),
      Resource.countDocuments(),
    ]);

    const totalStudents = courses.reduce((sum, c) => sum + c.enrolledCount, 0);
    const totalSeats = courses.reduce((sum, c) => sum + c.seatLimit, 0);
    const paidEnrollments = enrollments.filter(
      (e) => e.paymentStatus === "paid"
    ).length;

    return res.status(200).json({
      success: true,
      stats: {
        totalCourses: courses.length,
        totalStudents,
        totalSeats,
        paidEnrollments,
        resourceCount,
      },
      courses,
      recentEnrollments: enrollments.slice(0, 8),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/dashboard/admin
export async function getAdminStats(req, res, next) {
  try {
    const [
      totalUsers,
      blockedUsers,
      unlockedStudents,
      totalCourses,
      totalResources,
      activeCodes,
      paidEnrollments,
      statusBreakdown,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isBlocked: true }),
      User.countDocuments({ role: "student", hasToolsAccess: true }),
      Course.countDocuments(),
      Resource.countDocuments(),
      AccessCode.countDocuments({ isActive: true }),
      Enrollment.find({ paymentStatus: "paid" }).select("amount currency"),
      Enrollment.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    const revenueBDT = paidEnrollments
      .filter((e) => e.currency === "BDT")
      .reduce((sum, e) => sum + e.amount, 0);

    const revenueUSD = paidEnrollments
      .filter((e) => e.currency === "USD")
      .reduce((sum, e) => sum + e.amount, 0);

    const chartData = [
      "pending",
      "paid",
      "approved",
      "completed",
      "cancelled",
    ].map((status) => {
      const found = statusBreakdown.find((s) => s._id === status);
      return {
        status: status.charAt(0).toUpperCase() + status.slice(1),
        count: found ? found.count : 0,
      };
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        blockedUsers,
        unlockedStudents,
        totalCourses,
        totalResources,
        activeCodes,
        paidCount: paidEnrollments.length,
        revenueBDT,
        revenueUSD,
      },
      chartData,
    });
  } catch (error) {
    next(error);
  }
}