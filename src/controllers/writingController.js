import { WritingEntry } from "../models/WritingEntry.js";
import { evaluateWritingSubmission } from "../services/geminiService.js";

export async function getWritingEntries(req, res, next) {
  try {
    const entries = await WritingEntry.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });
    res.json({ entries });
  } catch (err) {
    next(err);
  }
}

export async function evaluateWriting(req, res, next) {
  try {
    const text = String(req.body?.text || "").trim();
    const prompt = String(req.body?.prompt || "").trim();
    const level = String(req.body?.level || "B1").toUpperCase();

    if (text.length < 15) {
      return res
        .status(400)
        .json({ message: "Please write at least 15 characters to evaluate." });
    }

    const result = await evaluateWritingSubmission({ prompt, text, level });
    const entry = await WritingEntry.create({
      owner: req.user._id,
      prompt,
      text,
      level: ["A1", "A2", "B1", "B2", "C1", "C2"].includes(level) ? level : "B1",
      overallScore: Number(result?.overallScore ?? 0),
      grammarScore: Number(result?.grammarScore ?? 0),
      vocabularyScore: Number(result?.vocabularyScore ?? 0),
      coherenceScore: Number(result?.coherenceScore ?? 0),
      feedbackSummary: String(result?.feedbackSummary || ""),
      corrections: Array.isArray(result?.corrections)
        ? result.corrections
            .map((c) => ({
              original: String(c?.original || "").trim(),
              corrected: String(c?.corrected || "").trim(),
              reason: String(c?.reason || "").trim(),
            }))
            .filter((c) => c.original && c.corrected)
        : [],
      improvedVersion: String(result?.improvedVersion || ""),
    });

    res.status(201).json({ entry });
  } catch (err) {
    next(err);
  }
}

export async function deleteWritingEntry(req, res, next) {
  try {
    const entry = await WritingEntry.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!entry) {
      return res.status(404).json({ message: "Entry not found." });
    }
    res.json({ message: "Entry deleted." });
  } catch (err) {
    next(err);
  }
}