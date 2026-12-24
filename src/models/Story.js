import mongoose from "mongoose";

const quizQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: { type: [String], required: true },
    answerIndex: { type: Number, required: true },
    explanation: { type: String, default: "" },
  },
  { _id: false }
);

const vocabSchema = new mongoose.Schema(
  {
    word: { type: String, required: true },
    banglaMeaning: { type: String, default: "" },
  },
  { _id: false }
);

const storySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    topic: { type: String, required: true, trim: true, maxlength: 100 },
    level: {
      type: String,
      enum: ["A1", "A2", "B1", "B2", "C1", "C2"],
      default: "B1",
    },
    paragraphs: { type: [String], required: true },
    vocabulary: { type: [vocabSchema], default: [] },
    quiz: { type: [quizQuestionSchema], default: [] },
    bestScore: { type: Number, default: null },
    attempts: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Story = mongoose.model("Story", storySchema);
export default Story;