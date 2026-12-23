import express from "express";
import multer from "multer";
import { verifyToken, verifyToolsAccess } from "../middleware/auth.js";
import {
  getDecks,
  createDeck,
  deleteDeck,
  getDeckCards,
  addCardManual,
  addCardsFromPaste,
  addCardsFromPhoto,
  toggleFavorite,
  setMastery,
  deleteCard,
} from "../controllers/flashcardController.js";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG, or WEBP images are allowed."));
    }
  },
});

router.use(verifyToken, verifyToolsAccess);

router.get("/decks", getDecks);
router.post("/decks", createDeck);
router.delete("/decks/:id", deleteDeck);
router.get("/decks/:id/cards", getDeckCards);

router.post("/decks/:id/cards/manual", addCardManual);
router.post("/decks/:id/cards/paste", addCardsFromPaste);
router.post("/decks/:id/cards/photo", upload.single("image"), addCardsFromPhoto);

router.patch("/cards/:cardId/favorite", toggleFavorite);
router.patch("/cards/:cardId/mastery", setMastery);
router.delete("/cards/:cardId", deleteCard);

export default router;