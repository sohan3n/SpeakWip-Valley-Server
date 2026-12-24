import { Story } from "../models/Story.js";
import {
  generateStoryContent,
  translateSelectionToBangla,
} from "../services/geminiService.js";

export async function getStories(req, res, next) {
  try {
    const stories = await Story.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });
    res.json({ stories });
  } catch (err) {
    next(err);
  }
}

export async function getStoryById(req, res, next) {
  try {
    const story = await Story.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!story) {
      return res.status(404).json({ message: "Story not found." });
    }
    res.json({ story });
  } catch (err) {
    next(err);
  }
}

export async function generateStory(req, res, next) {
  try {
    const topic = String(req.body?.topic || "").trim();
    const level = String(req.body?.level || "B1").toUpperCase();
    if (!topic) {
      return res.status(400).json({ message: "Please provide a story topic." });
    }

    const generated = await generateStoryContent({ topic, level });
    if (!generated?.title || !Array.isArray(generated?.paragraphs)) {
      return res
        .status(502)
        .json({ message: "AI could not generate a valid story. Please retry." });
    }

    const story = await Story.create({
      owner: req.user._id,
      title: String(generated.title).trim(),
      topic,
      level: ["A1", "A2", "B1", "B2", "C1", "C2"].includes(level) ? level : "B1",
      paragraphs: generated.paragraphs.map((p) => String(p).trim()).filter(Boolean),
      vocabulary: Array.isArray(generated.vocabulary)
        ? generated.vocabulary.map((v) => ({
            word: String(v?.word || "").trim(),
            banglaMeaning: String(v?.banglaMeaning || "").trim(),
          })).filter((v) => v.word)
        : [],
      quiz: Array.isArray(generated.quiz)
        ? generated.quiz.map((q) => ({
            question: String(q?.question || "").trim(),
            options: Array.isArray(q?.options)
              ? q.options.map((o) => String(o).trim())
              : [],
            answerIndex: Number(q?.answerIndex ?? 0),
            explanation: String(q?.explanation || "").trim(),
          })).filter((q) => q.question && q.options.length >= 2)
        : [],
    });

    res.status(201).json({ story });
  } catch (err) {
    next(err);
  }
}

export async function submitQuiz(req, res, next) {
  try {
    const story = await Story.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!story) {
      return res.status(404).json({ message: "Story not found." });
    }

    const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    const results = story.quiz.map((q, idx) => {
      const selected = typeof answers[idx] === "number" ? answers[idx] : -1;
      const isCorrect = selected === q.answerIndex;
      return {
        questionIndex: idx,
        selectedIndex: selected,
        correctIndex: q.answerIndex,
        isCorrect,
        explanation: q.explanation || "",
      };
    });

    const correctCount = results.filter((r) => r.isCorrect).length;
    const total = story.quiz.length;
    const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    story.attempts += 1;
    if (story.bestScore === null || score > story.bestScore) {
      story.bestScore = score;
    }
    await story.save();

    res.json({ score, correctCount, total, bestScore: story.bestScore, results });
  } catch (err) {
    next(err);
  }
}

export async function translateSelection(req, res, next) {
  try {
    const text = String(req.body?.text || "").trim();
    const context = String(req.body?.context || "").trim();
    if (!text) {
      return res.status(400).json({ message: "Please select text to translate." });
    }

    const result = await translateSelectionToBangla({ text, context });
    res.json({
      original: text,
      bangla: result?.bangla || "",
      note: result?.note || "",
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteStory(req, res, next) {
  try {
    const story = await Story.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!story) {
      return res.status(404).json({ message: "Story not found." });
    }
    res.json({ message: "Story deleted." });
  } catch (err) {
    next(err);
  }
}