import mongoose from "mongoose";

const correctionSchema = new mongoose.Schema(
  {
    original: { type: String, required: true },
    corrected: { type: String, required: true },
    reason: { type: String, default: "" },
  },
  { _id: false }
);

const writingEntrySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    prompt: { type: String, trim: true, default: "" },
    text: { type: String, required: true, trim: true },
    level: {
      type: String,
      enum: ["A1", "A2", "B1", "B2", "C1", "C2"],
      default: "B1",
    },
    overallScore: { type: Number, default: 0 },
    grammarScore: { type: Number, default: 0 },
    vocabularyScore: { type: Number, default: 0 },
    coherenceScore: { type: Number, default: 0 },
    feedbackSummary: { type: String, default: "" },
    corrections: { type: [correctionSchema], default: [] },
    improvedVersion: { type: String, default: "" },
  },
  { timestamps: true }
);

export const WritingEntry = mongoose.model("WritingEntry", writingEntrySchema);
export default WritingEntry;