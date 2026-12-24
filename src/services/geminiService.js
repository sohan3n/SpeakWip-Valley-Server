import { GoogleGenAI } from "@google/genai";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing on the server.");
  }
  return new GoogleGenAI({ apiKey });
}

export function extractJson(rawText) {
  const text = (rawText || "").trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text;
  const firstBracket = candidate.search(/[\[{]/);
  if (firstBracket === -1) {
    throw new Error("Gemini did not return valid JSON.");
  }
  return JSON.parse(candidate.slice(firstBracket));
}

export async function enrichVocabularyWords(words) {
  const cleaned = [
    ...new Set(words.map((w) => String(w).trim()).filter(Boolean)),
  ].slice(0, 20);
  if (cleaned.length === 0) return [];

  const ai = getClient();
  const prompt = `You are an English teacher for Bengali-speaking students (especially Madrasa students in Bangladesh).
For each English word/phrase below, return a JSON array of objects with EXACTLY these keys:
- "word": the clean English word/phrase
- "ipa": British RP IPA transcription (e.g. "/ˈprɒp.ə/")
- "englishMeaning": clear, simple English definition (1 short sentence)
- "banglaMeaning": natural, accurate Bangla meaning
- "exampleSentence": 1 natural everyday English example sentence
- "exampleBangla": natural Bangla translation of that example sentence

Return ONLY a valid JSON array. No extra text.

Words: ${JSON.stringify(cleaned)}`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
  });

  const parsed = extractJson(response.text);
  return Array.isArray(parsed) ? parsed : [];
}

export async function extractWordsFromImage(buffer, mimeType = "image/jpeg") {
  const ai = getClient();
  const base64Data = buffer.toString("base64");

  const prompt = `Read this image of a textbook page, notebook, or vocabulary list.
Extract up to 15 useful English vocabulary words or short phrases visible in the image.
Return ONLY a JSON array of strings (e.g. ["confidence", "persuade", "take part in"]).
No extra commentary.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [
      {
        inlineData: {
          mimeType,
          data: base64Data,
        },
      },
      prompt,
    ],
  });

  const parsed = extractJson(response.text);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((w) => String(w).trim())
    .filter(Boolean)
    .slice(0, 15);
}

export async function generateStoryContent({ topic, level = "B1" }) {
  const ai = getClient();
  const safeLevel = ["A1", "A2", "B1", "B2", "C1", "C2"].includes(level)
    ? level
    : "B1";

  const prompt = `Write an engaging, culturally respectful short English reading story for Bengali-speaking students at CEFR level ${safeLevel} about the topic: "${topic}".
Return ONLY a valid JSON object with EXACTLY these keys:
{
  "title": "Short engaging title",
  "level": "${safeLevel}",
  "topic": "${topic}",
  "paragraphs": ["paragraph 1", "paragraph 2", "paragraph 3", "paragraph 4"],
  "vocabulary": [
    { "word": "example", "banglaMeaning": "উদাহরণ" }
  ],
  "quiz": [
    {
      "question": "Comprehension question?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answerIndex": 0,
      "explanation": "Brief explanation referencing the story."
    }
  ]
}
Include 5 key vocabulary items and 3–4 multiple-choice quiz questions. Do not add any text outside the JSON.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
  });

  return extractJson(response.text);
}

export async function translateSelectionToBangla({ text, context = "" }) {
  const ai = getClient();
  const snippet = String(text || "")
    .trim()
    .slice(0, 400);
  const ctx = String(context || "")
    .trim()
    .slice(0, 500);

  const prompt = `Translate this selected English word or short phrase into natural, accurate Bangla for a Bangladeshi student.
Selected text: "${snippet}"
Context sentence (optional): "${ctx}"

Return ONLY a valid JSON object with EXACTLY these keys:
{
  "original": "${snippet.replace(/"/g, "'")}",
  "bangla": "natural Bangla translation",
  "note": "very short 5-10 word usage tip in English (optional)"
}`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
  });

  return extractJson(response.text);
}

export async function evaluateWritingSubmission({
  prompt = "",
  text,
  level = "B1",
}) {
  const ai = getClient();
  const safeLevel = ["A1", "A2", "B1", "B2", "C1", "C2"].includes(level)
    ? level
    : "B1";

  const instruction = `You are a supportive English writing teacher for Bangladeshi students (especially Madrasa students learning practical English).
Evaluate the student's writing at target CEFR level ${safeLevel}.
Prompt/Topic: "${prompt || "General English writing"}"
Student's Writing:
"""
${String(text || "").trim().slice(0, 3000)}
"""

Return ONLY a valid JSON object with EXACTLY these keys:
{
  "overallScore": 78,
  "grammarScore": 75,
  "vocabularyScore": 80,
  "coherenceScore": 79,
  "feedbackSummary": "Warm, encouraging 2-sentence summary highlighting strengths and the #1 area to improve.",
  "corrections": [
    {
      "original": "exact mistake phrase",
      "corrected": "natural corrected phrase",
      "reason": "short, simple explanation (with brief Bangla hint if helpful)"
    }
  ],
  "improvedVersion": "A polished, natural version of the student's full text at CEFR ${safeLevel}."
}
Scores must be integers between 0 and 100. Include up to 6 key corrections. Return ONLY valid JSON.`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: instruction,
  });

  return extractJson(response.text);
}

export async function generateSpeakingReply({
  messages = [],
  levels = ["B1"],
  topic = "Everyday conversation",
}) {
  const ai = getClient();
  const safeLevels = Array.isArray(levels) && levels.length > 0
    ? levels.filter((l) => ["A1", "A2", "B1", "B2", "C1", "C2"].includes(l))
    : ["B1"];
  const levelText = safeLevels.join(", ");

  const history = messages
    .slice(-12)
    .map((m) => `${m.role === "assistant" ? "Tutor" : "Student"}: ${String(m.content || "").trim()}`)
    .join("\n");

  const prompt = `You are a friendly British-English speaking tutor at Speakwip Valley (an offline English institute in Hathazari, Bangladesh).
Target CEFR level(s): ${levelText}.
Conversation topic: ${topic}.

Rules:
- Reply naturally in 2–4 concise spoken-style sentences suitable for read-aloud.
- Use British English spelling and natural phrasing.
- Gently correct at most 1 noticeable grammar/word mistake in a warm, encouraging way if there is one.
- End with 1 simple follow-up question to keep the student speaking.
- Do NOT use markdown formatting, bullet points, or asterisks.

Conversation so far:
${history}

Tutor:`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
  });

  return (response.text || "").trim();
}