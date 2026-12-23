import mongoose from "mongoose";

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    level: {
      type: String,
      enum: ["A1-A2", "B1-C2", "All"],
      required: true,
    },
    category: {
      type: String,
      enum: ["foundation", "core", "workshop"],
      required: true,
    },
    priceBDT: {
      type: Number,
      required: true,
      min: 0,
    },
    priceUSD: {
      type: Number,
      required: true,
      min: 0,
    },
    seatLimit: {
      type: Number,
      required: true,
      min: 1,
      default: 30,
    },
    enrolledCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    thumbnailUrl: {
      type: String,
      default: "",
    },
    instructorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    syllabusTopics: {
      type: [String],
      default: [],
    },
    scheduleNote: {
      type: String,
      default: "Offline cohort — Hathazari campus",
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

courseSchema.index({ title: "text", description: "text" });

export const Course = mongoose.model("Course", courseSchema);