import mongoose from "mongoose";
import { User } from "../models/User.js";
import { sanitizeUser } from "../services/tokenService.js";

// PATCH /api/users/profile (Authenticated user — name & avatar only)
export async function updateProfile(req, res, next) {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name.trim();
    if (req.body.avatar !== undefined) updates.avatar = req.body.avatar.trim();

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
    });

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/users?search=&role=&status= (Admin)
export async function getAllUsers(req, res, next) {
  try {
    const search = String(req.query.search || "").trim();
    const role = String(req.query.role || "").trim();
    const status = String(req.query.status || "").trim();

    const filter = {};
    if (role && role !== "all") filter.role = role;
    if (status === "blocked") filter.isBlocked = true;
    else if (status === "active") filter.isBlocked = false;

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: regex }, { email: regex }, { cohortNote: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      users: users.map(sanitizeUser),
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/users/:id/role (Admin — cannot demote self)
export async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    if (id === req.user._id.toString() && role !== "admin") {
      return res.status(400).json({
        success: false,
        message: "You cannot demote your own admin account.",
      });
    }

    const user = await User.findByIdAndUpdate(id, { role }, { new: true });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      message: `Role updated to ${role}.`,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/users/:id/block (Admin — cannot block self)
export async function toggleUserBlock(req, res, next) {
  try {
    const { id } = req.params;
    const { isBlocked } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    if (id === req.user._id.toString() && isBlocked) {
      return res.status(400).json({
        success: false,
        message: "You cannot block your own admin account.",
      });
    }

    const user = await User.findByIdAndUpdate(id, { isBlocked }, { new: true });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      message: isBlocked ? "User blocked immediately." : "User unblocked.",
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/users/:id/tools-access (Admin one-click grant/revoke for offline students)
export async function updateUserToolsAccess(req, res, next) {
  try {
    const { id } = req.params;
    const { hasToolsAccess, cohortNote } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    const updates = {
      hasToolsAccess,
      accessSource: hasToolsAccess ? "offline_cohort" : "none",
    };
    if (cohortNote !== undefined) updates.cohortNote = cohortNote.trim();

    const user = await User.findByIdAndUpdate(id, updates, { new: true });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      message: hasToolsAccess
        ? "Tools access granted."
        : "Tools access revoked.",
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}