import crypto from "crypto";
import mongoose from "mongoose";
import { AccessCode } from "../models/AccessCode.js";
import { User } from "../models/User.js";
import { sanitizeUser } from "../services/tokenService.js";

function generateBatchCode() {
  return `SWV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

// GET /api/access-codes (Admin)
export async function getAccessCodes(req, res, next) {
  try {
    const codes = await AccessCode.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, codes });
  } catch (error) {
    next(error);
  }
}

// POST /api/access-codes (Admin)
export async function createAccessCode(req, res, next) {
  try {
    const rawCode = req.body.code
      ? req.body.code.trim().toUpperCase()
      : generateBatchCode();

    const exists = await AccessCode.findOne({ code: rawCode });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: "That access code already exists.",
      });
    }

    const accessCode = await AccessCode.create({
      code: rawCode,
      batchLabel: req.body.batchLabel.trim(),
      maxUses: req.body.maxUses || 30,
      expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Cohort access code created.",
      accessCode,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/access-codes/:id (Admin toggle active/inactive)
export async function toggleAccessCode(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid ID." });
    }

    const accessCode = await AccessCode.findById(id);
    if (!accessCode) {
      return res.status(404).json({ success: false, message: "Code not found." });
    }

    accessCode.isActive = req.body.isActive;
    await accessCode.save();

    return res.status(200).json({
      success: true,
      message: `Code ${accessCode.isActive ? "activated" : "deactivated"}.`,
      accessCode,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/access-codes/redeem (Student)
export async function redeemAccessCode(req, res, next) {
  try {
    const normalizedCode = req.body.code.trim().toUpperCase();
    const accessCode = await AccessCode.findOne({ code: normalizedCode });

    if (!accessCode || !accessCode.isActive) {
      return res.status(404).json({
        success: false,
        message: "Invalid or inactive cohort code.",
      });
    }

    if (accessCode.expiresAt && accessCode.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: "This cohort code has expired.",
      });
    }

    const alreadyRedeemed = accessCode.redeemedBy.some(
      (id) => id.toString() === req.user._id.toString()
    );
    if (alreadyRedeemed) {
      return res.status(400).json({
        success: false,
        message: "You have already redeemed this code.",
      });
    }

    if (accessCode.usedCount >= accessCode.maxUses) {
      return res.status(400).json({
        success: false,
        message: "This cohort code has reached its usage limit.",
      });
    }

    accessCode.usedCount += 1;
    accessCode.redeemedBy.push(req.user._id);
    await accessCode.save();

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        hasToolsAccess: true,
        accessSource: "cohort_code",
        cohortNote: accessCode.batchLabel,
      },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: `Cohort code redeemed! Tools unlocked for ${accessCode.batchLabel}.`,
      user: sanitizeUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
}