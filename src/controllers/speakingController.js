import { generateSpeakingReply } from "../services/geminiService.js";

export async function chatWithSpeakingTutor(req, res, next) {
  try {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const levels = Array.isArray(req.body?.levels) ? req.body.levels : ["B1"];
    const topic = String(req.body?.topic || "Everyday conversation").trim();

    if (messages.length === 0) {
      return res.status(400).json({ message: "Message history cannot be empty." });
    }

    const reply = await generateSpeakingReply({ messages, levels, topic });
    if (!reply) {
      return res.status(502).json({ message: "AI tutor did not reply. Please retry." });
    }

    res.json({ reply });
  } catch (err) {
    next(err);
  }
}