import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const AUTH_COOKIE_NAME = "swv_token";

const baseCookieOptions = {
  httpOnly: true, // Blocks JavaScript access (XSS protection)
  secure: env.isProd, // HTTPS only in production
  sameSite: env.isProd ? "none" : "lax", // Allows cross-domain Vercel <-> Render cookies
};

export function signToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...baseCookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
}

export function clearAuthCookie(res) {
  // Must match httpOnly / secure / sameSite flags to clear reliably
  res.clearCookie(AUTH_COOKIE_NAME, baseCookieOptions);
}

export function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatar: user.avatar || "",
    role: user.role,
    isBlocked: user.isBlocked,
    isVerified: user.isVerified,
    hasToolsAccess: user.hasToolsAccess,
    accessSource: user.accessSource,
    cohortNote: user.cohortNote || "",
    createdAt: user.createdAt,
  };
}