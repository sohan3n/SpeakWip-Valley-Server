import mongoose from "mongoose";
import { Resource } from "../models/Resource.js";

// GET /api/resources?type=&level=&search=
export async function getResources(req, res, next) {
  try {
    const type = String(req.query.type || "").trim();
    const level = String(req.query.level || "").trim();
    const search = String(req.query.search || "").trim();

    const filter = {};
    if (type && type !== "all") filter.type = type;
    if (level && level !== "all") filter.cefrLevels = level;
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { title: regex },
        { creatorName: regex },
        { description: regex },
      ];
    }

    const resources = await Resource.find(filter)
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      resources,
    });
  } catch (error) {
    next(error);
  }
}

export async function createResource(req, res, next) {
  try {
    const resource = await Resource.create({
      ...req.body,
      createdBy: req.user._id,
    });
    return res.status(201).json({
      success: true,
      message: "Resource added successfully.",
      resource,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateResource(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid resource ID." });
    }

    const resource = await Resource.findById(id);
    if (!resource) {
      return res.status(404).json({ success: false, message: "Resource not found." });
    }

    const isOwner = resource.createdBy.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You can only edit resources you created.",
      });
    }

    Object.assign(resource, req.body);
    await resource.save();

    return res.status(200).json({
      success: true,
      message: "Resource updated successfully.",
      resource,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteResource(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid resource ID." });
    }

    const resource = await Resource.findById(id);
    if (!resource) {
      return res.status(404).json({ success: false, message: "Resource not found." });
    }

    const isOwner = resource.createdBy.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You can only delete resources you created.",
      });
    }

    await resource.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Resource deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}