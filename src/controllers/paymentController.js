import crypto from "crypto";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { Course } from "../models/Course.js";
import { Enrollment } from "../models/Enrollment.js";
import { User } from "../models/User.js";
import {
  initSSLCommerzPayment,
  isSSLConfigured,
  validateSSLCommerzPayment,
} from "../services/sslcommerzService.js";
import {
  createStripeCheckoutSession,
  isStripeConfigured,
  retrieveStripeSession,
} from "../services/stripeService.js";

/**
 * Idempotent helper: marks an enrollment paid, increments seat count,
 * and unlocks the student's 4-Skills & AI tools access.
 */
async function markEnrollmentPaid(enrollment) {
  if (enrollment.paymentStatus === "paid") {
    return enrollment;
  }

  enrollment.paymentStatus = "paid";
  enrollment.status = "paid";
  enrollment.paidAt = new Date();
  await enrollment.save();

  if (enrollment.type === "course" && enrollment.courseId) {
    await Course.findByIdAndUpdate(enrollment.courseId, {
      $inc: { enrolledCount: 1 },
    });
  }

  const accessSource =
    enrollment.type === "course" ? "course_enrollment" : "tools_pass";

  await User.findByIdAndUpdate(enrollment.studentId, {
    hasToolsAccess: true,
    accessSource,
  });

  return enrollment;
}

// POST /api/payments/initiate
export async function initiatePayment(req, res, next) {
  try {
    const { type, courseId, paymentMethod } = req.body;
    const student = req.user;

    let itemTitle = "Speakwip Valley — 4-Skills AI Tools Pass";
    let amountBDT = env.toolsPassPriceBDT;
    let amountUSD = env.toolsPassPriceUSD;
    let resolvedCourseId = null;

    if (type === "course") {
      if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({
          success: false,
          message: "Valid courseId is required.",
        });
      }

      const course = await Course.findById(courseId);
      if (!course || !course.isPublished) {
        return res.status(404).json({
          success: false,
          message: "Course not found.",
        });
      }

      // Business rule 1: Prevent duplicate active enrollment
      const alreadyEnrolled = await Enrollment.findOne({
        studentId: student._id,
        courseId: course._id,
        type: "course",
        status: { $in: ["paid", "approved", "completed"] },
      });
      if (alreadyEnrolled) {
        return res.status(400).json({
          success: false,
          message: "You are already enrolled in this course.",
        });
      }

      // Business rule 2: Enforce seat capacity on the server
      if (course.enrolledCount >= course.seatLimit) {
        return res.status(400).json({
          success: false,
          message: "This batch is currently full.",
        });
      }

      itemTitle = course.title;
      amountBDT = course.priceBDT; // Always pulled from DB, never client
      amountUSD = course.priceUSD;
      resolvedCourseId = course._id;
    }

    const transactionId = `SWV-${Date.now()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    if (paymentMethod === "stripe") {
      if (!isStripeConfigured()) {
        return res.status(503).json({
          success: false,
          message: "Stripe sandbox is not configured on the server yet.",
        });
      }

      const enrollment = await Enrollment.create({
        studentId: student._id,
        courseId: resolvedCourseId,
        type,
        paymentMethod: "stripe",
        transactionId,
        amount: amountUSD,
        currency: "USD",
      });

      const session = await createStripeCheckoutSession({
        title: itemTitle,
        amountUSD,
        transactionId,
        customerEmail: student.email,
      });

      enrollment.gatewaySessionId = session.id;
      await enrollment.save();

      return res.status(200).json({
        success: true,
        paymentUrl: session.url,
        transactionId,
      });
    }

    // SSLCommerz (BDT)
    if (!isSSLConfigured()) {
      return res.status(503).json({
        success: false,
        message: "SSLCommerz sandbox is not configured on the server yet.",
      });
    }

    await Enrollment.create({
      studentId: student._id,
      courseId: resolvedCourseId,
      type,
      paymentMethod: "sslcommerz",
      transactionId,
      amount: amountBDT,
      currency: "BDT",
    });

    const sslResponse = await initSSLCommerzPayment({
      title: itemTitle,
      amountBDT,
      transactionId,
      student,
    });

    if (!sslResponse?.GatewayPageURL) {
      return res.status(502).json({
        success: false,
        message: "Failed to create SSLCommerz payment session.",
      });
    }

    return res.status(200).json({
      success: true,
      paymentUrl: sslResponse.GatewayPageURL,
      transactionId,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/payments/stripe/verify
export async function verifyStripePayment(req, res, next) {
  try {
    const { sessionId } = req.body;
    const session = await retrieveStripeSession(sessionId);

    if (session.payment_status !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Payment has not been completed yet.",
      });
    }

    const transactionId = session.metadata?.transactionId;
    const enrollment = await Enrollment.findOne({ transactionId });

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: "Enrollment record not found.",
      });
    }

    if (enrollment.studentId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized payment verification attempt.",
      });
    }

    await markEnrollmentPaid(enrollment);

    return res.status(200).json({
      success: true,
      message: "Payment verified and tools unlocked!",
      enrollment,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/payments/ssl/success (called by SSLCommerz server redirect)
export async function sslSuccess(req, res) {
  try {
    const { tran_id, val_id } = req.body;
    if (!tran_id || !val_id) {
      return res.redirect(`${env.clientUrl}/payment/fail`);
    }

    const validation = await validateSSLCommerzPayment(val_id);
    if (validation?.status !== "VALID" && validation?.status !== "VALIDATED") {
      return res.redirect(`${env.clientUrl}/payment/fail?tranId=${tran_id}`);
    }

    const enrollment = await Enrollment.findOne({ transactionId: tran_id });
    if (!enrollment) {
      return res.redirect(`${env.clientUrl}/payment/fail?tranId=${tran_id}`);
    }

    await markEnrollmentPaid(enrollment);
    return res.redirect(
      `${env.clientUrl}/payment/success?method=sslcommerz&tranId=${tran_id}`
    );
  } catch {
    return res.redirect(`${env.clientUrl}/payment/fail`);
  }
}

// POST /api/payments/ssl/fail
export async function sslFail(req, res) {
  const { tran_id } = req.body || {};
  if (tran_id) {
    await Enrollment.findOneAndUpdate(
      { transactionId: tran_id, paymentStatus: "pending" },
      { paymentStatus: "failed", status: "cancelled" }
    );
  }
  return res.redirect(
    `${env.clientUrl}/payment/fail${tran_id ? `?tranId=${tran_id}` : ""}`
  );
}

// POST /api/payments/ssl/cancel
export async function sslCancel(req, res) {
  const { tran_id } = req.body || {};
  if (tran_id) {
    await Enrollment.findOneAndUpdate(
      { transactionId: tran_id, paymentStatus: "pending" },
      { status: "cancelled" }
    );
  }
  return res.redirect(
    `${env.clientUrl}/payment/cancel${tran_id ? `?tranId=${tran_id}` : ""}`
  );
}