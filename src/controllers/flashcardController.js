import { Deck } from "../models/Deck.js";
import { Flashcard } from "../models/Flashcard.js";
import {
  enrichVocabularyWords,
  extractWordsFromImage,
} from "../services/geminiService.js";
import { lookupDictionaryAudio } from "../services/dictionaryService.js";

async function syncDeckCount(deckId) {
  const count = await Flashcard.countDocuments({ deck: deckId });
  await Deck.findByIdAndUpdate(deckId, { cardCount: count });
}

async function createEnrichedCards(deckId, ownerId, words) {
  const enriched = await enrichVocabularyWords(words);
  const created = [];

  for (const item of enriched) {
    if (!item?.word) continue;
    const dict = await lookupDictionaryAudio(item.word);
    const card = await Flashcard.create({
      deck: deckId,
      owner: ownerId,
      word: String(item.word).trim(),
      ipa: dict.ipa || item.ipa || "",
      audioUkUrl: dict.audioUkUrl || "",
      audioFallbackUrl: dict.audioFallbackUrl || "",
      englishMeaning: item.englishMeaning || "",
      banglaMeaning: item.banglaMeaning || "",
      exampleSentence: item.exampleSentence || "",
      exampleBangla: item.exampleBangla || "",
    });
    created.push(card);
  }

  await syncDeckCount(deckId);
  return created;
}

export async function getDecks(req, res, next) {
  try {
    const decks = await Deck.find({ owner: req.user._id }).sort({ updatedAt: -1 });
    res.json({ decks });
  } catch (err) {
    next(err);
  }
}

export async function createDeck(req, res, next) {
  try {
    const title = String(req.body?.title || "").trim();
    const description = String(req.body?.description || "").trim();
    if (!title) {
      return res.status(400).json({ message: "Deck title is required." });
    }
    const deck = await Deck.create({
      owner: req.user._id,
      title,
      description,
    });
    res.status(201).json({ deck });
  } catch (err) {
    next(err);
  }
}

export async function deleteDeck(req, res, next) {
  try {
    const deck = await Deck.findOne({ _id: req.params.id, owner: req.user._id });
    if (!deck) {
      return res.status(404).json({ message: "Deck not found." });
    }
    await Flashcard.deleteMany({ deck: deck._id });
    await deck.deleteOne();
    res.json({ message: "Deck deleted." });
  } catch (err) {
    next(err);
  }
}

export async function getDeckCards(req, res, next) {
  try {
    const deck = await Deck.findOne({ _id: req.params.id, owner: req.user._id });
    if (!deck) {
      return res.status(404).json({ message: "Deck not found." });
    }
    const filter = { deck: deck._id, owner: req.user._id };
    if (req.query.favoritesOnly === "true") {
      filter.isFavorite = true;
    }
    const cards = await Flashcard.find(filter).sort({ createdAt: -1 });
    res.json({ deck, cards });
  } catch (err) {
    next(err);
  }
}

export async function addCardManual(req, res, next) {
  try {
    const deck = await Deck.findOne({ _id: req.params.id, owner: req.user._id });
    if (!deck) return res.status(404).json({ message: "Deck not found." });

    const word = String(req.body?.word || "").trim();
    if (!word) return res.status(400).json({ message: "Word is required." });

    const cards = await createEnrichedCards(deck._id, req.user._id, [word]);
    res.status(201).json({ cards });
  } catch (err) {
    next(err);
  }
}

export async function addCardsFromPaste(req, res, next) {
  try {
    const deck = await Deck.findOne({ _id: req.params.id, owner: req.user._id });
    if (!deck) return res.status(404).json({ message: "Deck not found." });

    const raw = String(req.body?.text || "");
    const words = raw
      .split(/[\n,;]+/)
      .map((w) => w.trim())
      .filter(Boolean)
      .slice(0, 20);

    if (words.length === 0) {
      return res.status(400).json({ message: "Please paste at least one word." });
    }

    const cards = await createEnrichedCards(deck._id, req.user._id, words);
    res.status(201).json({ cards, count: cards.length });
  } catch (err) {
    next(err);
  }
}

export async function addCardsFromPhoto(req, res, next) {
  try {
    const deck = await Deck.findOne({ _id: req.params.id, owner: req.user._id });
    if (!deck) return res.status(404).json({ message: "Deck not found." });

    if (!req.file) {
      return res.status(400).json({ message: "Please upload an image file." });
    }

    const extractedWords = await extractWordsFromImage(
      req.file.buffer,
      req.file.mimetype
    );
    if (extractedWords.length === 0) {
      return res
        .status(422)
        .json({ message: "No clear English vocabulary words found in image." });
    }

    const cards = await createEnrichedCards(deck._id, req.user._id, extractedWords);
    res.status(201).json({ extractedWords, cards, count: cards.length });
  } catch (err) {
    next(err);
  }
}

export async function toggleFavorite(req, res, next) {
  try {
    const card = await Flashcard.findOne({
      _id: req.params.cardId,
      owner: req.user._id,
    });
    if (!card) return res.status(404).json({ message: "Flashcard not found." });

    card.isFavorite = !card.isFavorite;
    await card.save();
    res.json({ card });
  } catch (err) {
    next(err);
  }
}

export async function setMastery(req, res, next) {
  try {
    const status = req.body?.masteryStatus;
    if (!["learning", "known"].includes(status)) {
      return res.status(400).json({ message: "Invalid mastery status." });
    }
    const card = await Flashcard.findOneAndUpdate(
      { _id: req.params.cardId, owner: req.user._id },
      { masteryStatus: status },
      { new: true }
    );
    if (!card) return res.status(404).json({ message: "Flashcard not found." });
    res.json({ card });
  } catch (err) {
    next(err);
  }
}

export async function deleteCard(req, res, next) {
  try {
    const card = await Flashcard.findOne({
      _id: req.params.cardId,
      owner: req.user._id,
    });
    if (!card) return res.status(404).json({ message: "Flashcard not found." });
    const deckId = card.deck;
    await card.deleteOne();
    await syncDeckCount(deckId);
    res.json({ message: "Flashcard deleted." });
  } catch (err) {
    next(err);
  }
}