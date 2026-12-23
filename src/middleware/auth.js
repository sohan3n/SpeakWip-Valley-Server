import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AUTH_COOKIE_NAME } from "../services/tokenService.js";

/**
 * 1. Authentication: Verifies the HttpOnly JWT cookie
 *    and syncs the live user document from MongoDB so blocks
 *    and role/tools-access changes apply IMMEDIATELY.
 */
export async function verifyToken(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const liveUser = await User.findById(decoded.userId);

    if (!liveUser) {
      return res.status(401).json({
        success: false,
        message: "Account no longer exists.",
      });
    }

    if (liveUser.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Contact Speakwip Valley admin.",
      });
    }

    req.user = liveUser;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session. Please log in again.",
    });
  }
}

/**
 * 2. Authorization: Blocks authenticated users whose role
 *    is not in allowedRoles (even if their JWT is valid).
 */
export function verifyRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });
    }
    next();
  };
}

/**
 * 3. Paid / Offline Cohort Guard: Protects 4-Skills & AI tools.
 *    Instructors and Admins bypass automatically.
 */
export function verifyToolsAccess(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (req.user.role === "admin" || req.user.role === "instructor") {
    return next();
  }

  if (!req.user.hasToolsAccess) {
    return res.status(403).json({
      success: false,
      code: "TOOLS_LOCKED",
      message:
        "Tools access is locked. Enroll in a course, unlock the Tools Pass, or redeem your offline cohort code.",
    });
  }

  next();
}