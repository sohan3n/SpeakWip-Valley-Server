import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    type: {
      type: String,
      enum: ["youtube", "podcast", "article"],
      required: true,
    },
    creatorName: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    cefrLevels: {
      type: [String],
      enum: ["A1", "A2", "B1", "B2", "C1", "C2"],
      default: ["A1", "A2", "B1"],
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    thumbnailUrl: {
      type: String,
      default: "",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export const Resource = mongoose.model("Resource", resourceSchema);