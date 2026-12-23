import mongoose from "mongoose";

const flashcardSchema = new mongoose.Schema(
  {
    deck: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Deck",
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    word: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    ipa: {
      type: String,
      default: "",
    },
    audioUkUrl: {
      type: String,
      default: "",
    },
    audioFallbackUrl: {
      type: String,
      default: "",
    },
    englishMeaning: {
      type: String,
      default: "",
    },
    banglaMeaning: {
      type: String,
      default: "",
    },
    exampleSentence: {
      type: String,
      default: "",
    },
    exampleBangla: {
      type: String,
      default: "",
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    masteryStatus: {
      type: String,
      enum: ["learning", "known"],
      default: "learning",
    },
  },
  { timestamps: true }
);

export const Flashcard = mongoose.model("Flashcard", flashcardSchema);
export default Flashcard;