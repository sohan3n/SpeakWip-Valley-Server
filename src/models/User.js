import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      default: null,
      select: false, // Never return passwordHash by default
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      default: undefined,
    },
    avatar: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ["student", "instructor", "admin"],
      default: "student",
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    verificationExpires: {
      type: Date,
      default: null,
      select: false,
    },
    hasToolsAccess: {
      type: Boolean,
      default: false,
    },
    accessSource: {
      type: String,
      enum: [
        "none",
        "course_enrollment",
        "tools_pass",
        "cohort_code",
        "offline_cohort",
      ],
      default: "none",
    },
    cohortNote: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);