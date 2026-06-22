import { chatJson } from "@/lib/gemini/client";
import type { MistakePattern } from "@/lib/exercises/mistakeLog";

// Mistake-pattern classifier. Mirrors aiCheck/aiExplain: one batched chatJson
// call, short timeout, graceful empty-map fallback, env-gated. Tags are advisory
// (grouping + summary only) and never affect a grade. Categories are coarse and
// human-readable so a mislabel is low-harm; the panel frames them as "you may be
// struggling with…", not an assertion.

export interface ClassifyItem {
  key: string; // composite attemptId::itemKey — globally unique
  prompt: string;
  correctAnswer: string;
  userAnswer: string;
  part: string;
}

function classifySignal() {
  const ms = Number(process.env.AI_CLASSIFY_TIMEOUT_MS ?? "9000");
  return AbortSignal.timeout(Number.isFinite(ms) ? ms : 9000);
}

function buildPrompt(items: ClassifyItem[]): string {
  const blocks = items
    .map((it) =>
      [
        `- key: ${it.key}`,
        `  part: ${it.part}`,
        `  question: ${JSON.stringify(it.prompt)}`,
        `  correct: ${JSON.stringify(it.correctAnswer)}`,
        `  learner: ${JSON.stringify(it.userAnswer || "(blank)")}`,
      ].join("\n"),
    )
    .join("\n");

  return [
    "You are a Cambridge English examiner grouping a learner's mistakes into recurring grammar/vocabulary PATTERNS so they can target study.",
    "For each item, give ONE short category that names the linguistic pattern the mistake belongs to.",
    'Use coarse, reusable categories shared across items where possible, e.g. "negative-prefixes", "preposition-choice", "verb-tense", "word-formation-suffix", "collocation", "linking-words", "articles", "phrasal-verbs", "comparatives".',
    "category = a lowercase-kebab slug; label = a short human title (e.g. \"Preposition choice\").",
    "Prefer reusing the SAME category for genuinely similar mistakes so patterns aggregate. If a mistake fits no clear pattern, use category \"other\", label \"Other\".",
    `\nItems:\n${blocks}`,
    '\nReply with strict JSON only: { "classifications": { "<key>": { "category": "<slug>", "label": "<Title>" }, ... } }',
    "Do not wrap in markdown fences.",
  ].join("\n");
}

/** Returns key → pattern for the items the model could classify. Empty on failure. */
export async function classifyMistakePatterns(
  items: ClassifyItem[],
): Promise<Record<string, MistakePattern>> {
  if (process.env.DISABLE_AI_CLASSIFY === "1") return {};
  if (items.length === 0) return {};

  try {
    const parsed = await chatJson<{ classifications?: Record<string, unknown> }>({
      prompt: buildPrompt(items),
      temperature: 0.2,
      maxTokens: 1800,
      signal: classifySignal(),
    });
    const raw = parsed.classifications ?? {};
    const out: Record<string, MistakePattern> = {};
    for (const it of items) {
      const value = raw[it.key];
      if (typeof value !== "object" || value === null) continue;
      const record = value as Record<string, unknown>;
      const category = String(record.category ?? "").trim().toLowerCase();
      const label = String(record.label ?? "").trim();
      if (category && label) out[it.key] = { category, label };
    }
    return out;
  } catch {
    return {};
  }
}

export interface PatternGroupForSummary {
  label: string;
  count: number;
  example: string;
}

/**
 * One-paragraph weekly summary. Constrained to name the top categories, cite a
 * concrete example, and give one actionable step — guarding against generic AI
 * encouragement. Best-effort: empty string on failure (panel shows groups only).
 */
export async function summarizeWeek(groups: PatternGroupForSummary[]): Promise<string> {
  if (process.env.DISABLE_AI_CLASSIFY === "1") return "";
  if (groups.length === 0) return "";

  const block = groups
    .map((g) => `- ${g.label} (${g.count} mistake${g.count === 1 ? "" : "s"}); example: ${JSON.stringify(g.example)}`)
    .join("\n");
  const prompt = [
    "Write ONE short paragraph (max 60 words) summarising this learner's recurring mistake patterns this week.",
    "You MUST: name the top 1-2 pattern labels exactly as given, refer to one concrete example, and end with one specific, actionable study step.",
    "Do NOT give generic encouragement ('keep up the good work', 'focus on your weak areas'). Be concrete and specific.",
    "Write plain text only — NO markdown, asterisks, bold, or underscores. The paragraph is shown verbatim in the UI.",
    `\nPatterns:\n${block}`,
    '\nReply with strict JSON only: { "summary": "<paragraph>" }. Do not wrap in markdown fences.',
  ].join("\n");

  try {
    const parsed = await chatJson<{ summary?: unknown }>({
      prompt,
      temperature: 0.3,
      maxTokens: 240,
      signal: classifySignal(),
    });
    return typeof parsed.summary === "string" ? stripInlineMarkdown(parsed.summary) : "";
  } catch {
    return "";
  }
}

// The summary renders as plain text, so strip any inline markdown the model emits
// (it likes to **bold** the pattern labels) — otherwise raw asterisks show in the UI.
function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1") // **bold**
    .replace(/__(.+?)__/g, "$1") // __bold__
    .replace(/[*_`]/g, "") // any stray emphasis/code markers
    .trim();
}
