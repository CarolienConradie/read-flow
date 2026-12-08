/**
 * ReadFlow Cloud Functions — AI-powered backend for passage generation,
 * question explanations, weekly reviews, and precomputed stats.
 *
 * The Anthropic API key is held server-side via Secret Manager so it never
 * ships in the Expo bundle.
 */
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { defineSecret } from "firebase-functions/params";
import { setGlobalOptions } from "firebase-functions/v2";
import * as admin from "firebase-admin";
import * as Sentry from "@sentry/node";
import Anthropic from "@anthropic-ai/sdk";
import type { DifficultyLevel, ReadingSession } from "@readflow/shared";

admin.initializeApp();

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV ?? "production",
  tracesSampleRate: 0.1,
});

setGlobalOptions({ region: "us-central1", maxInstances: 10 });

const anthropicKey = defineSecret("ANTHROPIC_API_KEY");
const MODEL = "claude-sonnet-4-6";

/** The fields of a stored session this rollup actually reads. */
type WeeklySession = Pick<
  ReadingSession,
  "wpm" | "comprehensionScore" | "difficultyLevel" | "grade"
>;

// Difficulty and session shapes come from @readflow/shared: these functions
// read and write the same Firestore documents the client does, so a local
// copy of the union was a third definition free to drift.
type Difficulty = DifficultyLevel;

const TARGET_WORDS: Record<Difficulty, number> = {
  beginner: 200,
  intermediate: 280,
  advanced: 360,
};

// Stable instruction block — marked for prompt caching. The volatile request
// (topic, difficulty) goes in the user message, so this cached prefix stays
// constant across calls and is reused once it exceeds the cache minimum.
const SYSTEM_PROMPT = `You are a reading-practice content author for ReadFlow, an app that trains reading comprehension and retention. You write original, factually careful non-fiction passages and high-quality comprehension questions.

Rules for passages:
- Original prose only. Engaging, well structured, and factually accurate. No headings, lists, or markdown.
- Match the requested difficulty:
  - beginner: everyday vocabulary, shorter sentences, concrete ideas.
  - intermediate: richer vocabulary, varied sentence structure, some abstraction.
  - advanced: sophisticated vocabulary, complex syntax, nuanced or technical ideas.
- Stay close to the requested word count.

Rules for questions — produce exactly 4, each with exactly 4 options and exactly one correct answer:
- Use each of the four types once: "literal" (a directly stated fact), "inference" (must be reasoned from the text), "main_idea" (the central point), and "vocabulary" (a word's meaning in context).
- Distractors must be plausible but clearly wrong on a careful read. Never write trick questions.
- "correctAnswer" is the 0-based index into "options" of the correct choice.
- "rationale" briefly explains why the correct option is right, grounded in the passage.`;

// JSON Schema for guaranteed-valid structured output. Kept to widely supported
// keywords (type/properties/required/enum/items/additionalProperties).
const PASSAGE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    text: { type: "string" },
    topic: { type: "string" },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["literal", "inference", "main_idea", "vocabulary"] },
          question: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          correctAnswer: { type: "integer" },
          rationale: { type: "string" },
        },
        required: ["type", "question", "options", "correctAnswer", "rationale"],
        additionalProperties: false,
      },
    },
  },
  required: ["title", "text", "topic", "questions"],
  additionalProperties: false,
};

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Generate a reading passage + 4 typed comprehension questions at a target
 * difficulty and topic.
 *
 * Phase 4 will extend this to: persist generated content to Firestore, target
 * readability precisely (Flesch-Kincaid), dedupe, and enforce per-user caps.
 */
export const generatePassage = onCall(
  { secrets: [anthropicKey], timeoutSeconds: 120 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "You must be signed in.");
    }

    const difficulty: Difficulty =
      request.data?.difficulty === "beginner" ||
      request.data?.difficulty === "advanced"
        ? request.data.difficulty
        : "intermediate";

    const topic =
      (typeof request.data?.topic === "string" && request.data.topic.trim()) ||
      "an interesting idea in science, psychology, history, or culture";

    const targetWords = TARGET_WORDS[difficulty];

    const client = new Anthropic({ apiKey: anthropicKey.value() });

    let data: {
      title?: string;
      text?: string;
      topic?: string;
      questions?: unknown[];
    };

    try {
      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 4096,
        system: [
          { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
        ],
        output_config: { format: { type: "json_schema", schema: PASSAGE_SCHEMA } },
        messages: [
          {
            role: "user",
            content: `Write a ${difficulty} reading passage of about ${targetWords} words about ${topic}. Then write the 4 comprehension questions.`,
          },
        ],
      });

      const block = response.content.find((b) => b.type === "text");
      data = JSON.parse(block && block.type === "text" ? block.text : "{}");
    } catch (err) {
      console.error("generatePassage failed:", err);
      throw new HttpsError("internal", "Could not generate a passage. Please try again.");
    }

    const text = data.text ?? "";
    const wordCount = countWords(text);

    return {
      passage: {
        title: data.title ?? "Untitled",
        text,
        topic: data.topic ?? topic,
        wordCount,
        difficultyLevel: difficulty,
        estimatedMinutes: Math.max(1, Math.round(wordCount / 200)),
      },
      questions: data.questions ?? [],
    };
  },
);

/**
 * Lightweight health check — verifies the function deployed and the secret is
 * wired, without spending meaningful tokens. Call it after your first deploy.
 */
export const health = onCall({ secrets: [anthropicKey] }, async (request) => {
  return {
    ok: true,
    model: MODEL,
    secretConfigured: Boolean(anthropicKey.value()),
    authed: Boolean(request.auth),
  };
});

/**
 * Explain a comprehension question — given the passage text, the question,
 * its options, the correct answer, and what the user picked, Claude explains
 * the concept the question tested and why the correct answer is right.
 */
export const explainQuestion = onCall(
  { secrets: [anthropicKey], timeoutSeconds: 30 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "You must be signed in.");
    }

    const { passage, question, userAnswer } = request.data ?? {};

    if (!passage?.text || !question?.question || userAnswer === undefined) {
      throw new HttpsError("invalid-argument", "Missing passage, question, or userAnswer.");
    }

    const client = new Anthropic({ apiKey: anthropicKey.value() });

    const correctAnswer = question.correctAnswer;
    const correctText = question.options[correctAnswer];
    const userChoice = question.options[userAnswer];
    const isCorrect = userAnswer === correctAnswer;

    const prompt = `You are a reading tutor. A user just answered a comprehension question about the following passage:

PASSAGE:
${passage.text}

QUESTION:
${question.question}

OPTIONS:
${question.options.map((o: string, i: number) => `${i}: ${o}`).join("\n")}

CORRECT ANSWER: ${correctAnswer} — "${correctText}"
USER'S ANSWER: ${userAnswer} — "${userChoice}"
USER GOT IT ${isCorrect ? "RIGHT" : "WRONG"}

Explain the concept this question was testing. In plain, encouraging language:
1. Briefly restate the concept or skill being tested (e.g., "This question tested your ability to infer meaning from context").
2. Explain why the correct answer is right, grounded in the passage.
3. If the user got it wrong, gently clarify the misunderstanding.
Keep it to 3-4 sentences. Be encouraging and specific.`;

    try {
      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 512,
        messages: [{ role: "user", content: prompt }],
      });

      const block = response.content.find((b) => b.type === "text");
      const explanation = block && block.type === "text" ? block.text : "";

      const typeLabels: Record<string, string> = {
        literal: "recalling a stated fact",
        inference: "reading between the lines",
        main_idea: "identifying the central point",
        vocabulary: "understanding a word in context",
      };

      return {
        explanation,
        concept: typeLabels[question.type] ?? "reading comprehension",
      };
    } catch (err) {
      console.error("explainQuestion failed:", err);
      throw new HttpsError("internal", "Could not generate explanation.");
    }
  },
);

/**
 * Generate a weekly reading review — reads the user's sessions from Firestore
 * and uses Claude to produce a personalised summary with strengths, areas to
 * watch, and a recommendation for the coming week.
 */
export const generateWeeklyReview = onCall(
  { secrets: [anthropicKey], timeoutSeconds: 30 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "You must be signed in.");
    }

    const uid = request.auth.uid;
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const client = new Anthropic({ apiKey: anthropicKey.value() });

    try {
      const snapshot = await admin
        .firestore()
        .collection("sessions")
        .where("userId", "==", uid)
        .where("createdAt", ">=", oneWeekAgo.toISOString())
        .orderBy("createdAt", "desc")
        .get();

      // Cast at the Firestore boundary — document data is untyped there.
      const sessions = snapshot.docs.map((d) => d.data() as WeeklySession);

      if (sessions.length === 0) {
        return {
          title: "No sessions this week",
          summary: "You didn't complete any reading sessions this week. Consistency is key — aim for at least one session each day.",
          strengths: [],
          recommendations: ["Set a daily reading reminder", "Start with just 5 minutes a day"],
          tip: "Even one short session builds the habit. Open ReadFlow and read something — anything — right now.",
        };
      }

      const sessionSummary = sessions.map((s, i) =>
        `Session ${i + 1}: WPM=${s.wpm}, Comprehension=${s.comprehensionScore}%, Difficulty=${s.difficultyLevel}, Grade=${s.grade}`
      ).join("\n");

      const avgWpm = Math.round(
        sessions.reduce((sum: number, s: WeeklySession) => sum + s.wpm, 0) / sessions.length,
      );
      const avgComp = Math.round(
        sessions.reduce((sum: number, s: WeeklySession) => sum + s.comprehensionScore, 0) / sessions.length,
      );

      const prompt = `You are reading coach for ReadFlow. A user completed ${sessions.length} reading sessions this week. Here are their results:

${sessionSummary}

Average WPM: ${avgWpm}
Average Comprehension: ${avgComp}%

Write a short, encouraging weekly review (4-5 sentences max) that:
1. Summarises their week in a sentence.
2. Highlights one strength.
3. Identifies one area to focus on next week.
4. Gives one specific, actionable tip.

Be warm and specific — reference their actual numbers.`;

      const response = await client.messages.create({
        model: MODEL,
        max_tokens: 512,
        messages: [{ role: "user", content: prompt }],
      });

      const block = response.content.find((b) => b.type === "text");
      const summary = block && block.type === "text" ? block.text : "";

      const strengths: string[] = [];
      const recommendations: string[] = [];

      if (avgComp >= 80) strengths.push("Strong comprehension — you're retaining what you read");
      else recommendations.push("Focus on comprehension — try reading slightly slower");

      if (avgWpm >= 300) strengths.push("Solid reading speed — you're covering ground efficiently");
      else recommendations.push("Build your reading speed with consistent daily practice");

      if (sessions.length >= 5) strengths.push("Great consistency — you read on most days this week");
      else if (sessions.length >= 3) strengths.push("Good consistency — you're building the habit");
      else recommendations.push("Try to read at least 5 times per week for steady improvement");

      return {
        title: `Week in Review — ${sessions.length} session${sessions.length > 1 ? "s" : ""}`,
        summary,
        strengths,
        recommendations,
        tip: avgComp < 80
          ? "After each session, review the questions you missed. Understanding why helps more than speed."
          : "Try challenging yourself with one difficulty level up this coming week.",
      };
    } catch (err) {
      console.error("generateWeeklyReview failed:", err);
      throw new HttpsError("internal", "Could not generate weekly review.");
    }
  },
);

/**
 * Precomputed stats rollup — triggered whenever a session document is written.
 * Maintains a user-level stats document so the client never has to query and
 * aggregate 1000+ sessions client-side.
 *
 * The stats document at `stats/{userId}` contains:
 *   - averageWpm, averageEffectiveWpm, averageComprehension
 *   - totalSessions, streak, bestWpm, bestGrade
 *   - lastSessionDate, updatedAt
 */
export const onSessionWritten = onDocumentWritten(
  { document: "sessions/{sessionId}", region: "us-central1" },
  async (event) => {
    const session = event.data?.after?.data();
    if (!session?.userId) return;

    const uid = session.userId;
    const db = admin.firestore();

    try {
      const sessionsSnap = await db
        .collection("sessions")
        .where("userId", "==", uid)
        .orderBy("createdAt", "desc")
        .get();

      const sessions = sessionsSnap.docs.map((d) => d.data());
      if (sessions.length === 0) return;

      let totalWpm = 0;
      let totalEffWpm = 0;
      let totalComp = 0;
      let totalScore = 0;
      let bestWpm = 0;
      let bestGrade = "—";
      let lastSessionDate: string | null = null;
      const dates: string[] = [];

      for (const s of sessions) {
        const wpm = s.wpm ?? 0;
        const comp = s.comprehensionScore ?? 0;
        totalWpm += wpm;
        totalEffWpm += (s.effectiveWpm ?? (wpm * comp) / 100);
        totalComp += comp;
        totalScore += s.adjustedScore ?? 0;
        if (wpm > bestWpm) bestWpm = wpm;
        if (s.grade && (bestGrade === "—" || s.grade < bestGrade)) bestGrade = s.grade;
        if (s.createdAt && (!lastSessionDate || s.createdAt > lastSessionDate)) lastSessionDate = s.createdAt;
        if (s.createdAt) dates.push(s.createdAt.split("T")[0]);
      }

      const n = sessions.length;
      const uniqueDates = [...new Set(dates)].sort().reverse();

      // Streak: count consecutive days ending at today
      let streak = 0;
      const today = new Date().toISOString().split("T")[0];
      let check = today;
      for (const d of uniqueDates) {
        if (d === check) {
          streak++;
          const prev = new Date(check);
          prev.setDate(prev.getDate() - 1);
          check = prev.toISOString().split("T")[0];
        } else if (d < check) {
          break;
        }
      }

      const gradeOrder = ["S", "A", "B", "C", "D", "F"];
      const orderedGrades = sessions
        .filter((s) => s.grade && gradeOrder.includes(s.grade))
        .sort((a, b) => gradeOrder.indexOf(a.grade) - gradeOrder.indexOf(b.grade));

      await db.collection("stats").doc(uid).set({
        averageWpm: Math.round(totalWpm / n),
        averageEffectiveWpm: Math.round(totalEffWpm / n),
        averageComprehension: Math.round(totalComp / n),
        averageAdjustedScore: Math.round(totalScore / n),
        totalSessions: n,
        streak,
        lastSessionWpm: sessions[0]?.wpm ?? 0,
        lastSessionDate,
        bestWpm,
        bestGrade: orderedGrades[0]?.grade ?? bestGrade,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.error("onSessionWritten failed:", err);
    }
  },
);
