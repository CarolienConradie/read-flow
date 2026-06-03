/**
 * ReadFlow Cloud Functions — Phase 3 backend foundation.
 *
 * Why this exists: the Anthropic API key must NEVER ship in the Expo app
 * (EXPO_PUBLIC_* vars are readable in the bundle). These callable functions hold
 * the key server-side and are the place all Claude calls live.
 *
 * `generatePassage` proves the pipeline ("a Cloud Function can call Claude with a
 * server-held key") and is the seed of Phase 4 (AI content generation).
 *
 * Deploy + secrets: see docs/BACKEND_SETUP.md. Requires the Firebase Blaze plan.
 */
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { setGlobalOptions } from "firebase-functions/v2";
import Anthropic from "@anthropic-ai/sdk";

setGlobalOptions({ region: "us-central1", maxInstances: 10 });

// The key is read from Secret Manager at runtime — set it once with:
//   firebase functions:secrets:set ANTHROPIC_API_KEY
const anthropicKey = defineSecret("ANTHROPIC_API_KEY");

// Per the Claude API guidance, default to the current frontier model. Switch to
// "claude-sonnet-4-6" if you want lower cost/latency for high-volume generation.
const MODEL = "claude-opus-4-8";

type Difficulty = "beginner" | "intermediate" | "advanced";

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
