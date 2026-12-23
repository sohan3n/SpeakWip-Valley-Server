import crypto from "crypto";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { sendVerificationEmail } from "../services/emailService.js";
import {
  clearAuthCookie,
  sanitizeUser,
  setAuthCookie,
  signToken,
} from "../services/tokenService.js";

const googleClient = env.googleClientId
  ? new OAuth2Client(env.googleClientId)
  : null;

function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function register(req, res, next) {
  try {
    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const rawVerifyToken = crypto.randomBytes(32).toString("hex");
    const verificationTokenHash = hashToken(rawVerifyToken);
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Always force role, block status & tools access server-side
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: "student",
      isBlocked: false,
      isVerified: false,
      hasToolsAccess: false,
      accessSource: "none",
      verificationTokenHash,
      verificationExpires,
    });

    const verificationUrl = `${env.clientUrl}/verify-email?token=${rawVerifyToken}`;
    await sendVerificationEmail({ to: email, name, verificationUrl });

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Account created! Please check your email to verify.",
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;

    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !user.passwordHash) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Contact Speakwip Valley admin.",
      });
    }

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function googleLogin(req, res, next) {
  try {
    if (!googleClient || !env.googleClientId) {
      return res.status(503).json({
        success: false,
        message: "Google login is not configured on the server yet.",
      });
    }

    const { idToken } = req.body;
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    const payload = ticket.getPayload();

    if (!payload?.email) {
      return res.status(400).json({
        success: false,
        message: "Invalid Google account payload.",
      });
    }

    const email = payload.email.trim().toLowerCase();
    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        name: payload.name || email.split("@")[0],
        email,
        googleId: payload.sub,
        avatar: payload.picture || "",
        role: "student",
        isBlocked: false,
        isVerified: true, // Google already verified this email
        hasToolsAccess: false,
        accessSource: "none",
      });
    } else if (!user.googleId) {
      user.googleId = payload.sub;
      user.isVerified = true;
      if (!user.avatar && payload.picture) user.avatar = payload.picture;
      await user.save();
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Contact Speakwip Valley admin.",
      });
    }

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Signed in with Google.",
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Google sign-in failed. Please try again.",
    });
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const tokenHash = hashToken(req.params.token);

    const user = await User.findOne({
      verificationTokenHash: tokenHash,
      verificationExpires: { $gt: new Date() },
    }).select("+verificationTokenHash +verificationExpires");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Verification link is invalid or has expired.",
      });
    }

    user.isVerified = true;
    user.verificationTokenHash = null;
    user.verificationExpires = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Email verified successfully!",
    });
  } catch (error) {
    next(error);
  }
}

export function logout(req, res) {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
}

export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}