import mongoose from "mongoose";

const deckSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    cardCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export const Deck = mongoose.model("Deck", deckSchema);
export default Deck;