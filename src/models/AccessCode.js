import mongoose from "mongoose";

const accessCodeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    batchLabel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    maxUses: {
      type: Number,
      required: true,
      min: 1,
      default: 30,
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    redeemedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    expiresAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export const AccessCode = mongoose.model("AccessCode", accessCodeSchema);