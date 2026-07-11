// Item-bank rubric judge (Phase B, U5a): scores ONE generated exercise for
// authenticity + level-fit and lists single-answer violations. Ported from
// the gen-quality ratchet's shared judge (active/ratchet-judge.mts) — SAME
// prompt, same rubric wording, same field shapes — so offline ratchet scores
// and the live admission gate stay directly comparable (plan KTD3/KTD4).
// Differences from the ratchet script: this module calls OpenRouter through
// the app's shared `chatJson` client (server env, JSON-mode parsing/fence
// stripping already handled there) instead of raw fetch, and reads the exam
// display name / target level from the exam registry instead of taking them
// as caller-supplied strings.
//
// Judge model is fixed to Sonnet (never `claude -p` — see plan KTD4: ~126K
// subscription tokens/spawn measured for CLI judging). ONE OpenRouter call
// per judgeExercise call; never throws — any failure (timeout, malformed
// JSON, API error) returns null-scored axes with `judgeError` set so the
// caller can retry or drop the candidate (admission.ts does both).

import "server-only";

import { chatJson } from "@/lib/gemini/client";
import { examEntry } from "@/lib/exams/registry";
import type { Exam, Exercise, PartId } from "@/lib/exercises/types";

export interface JudgeResult {
  authenticity: number | null;
  level: number | null;
  notes: string;
  violations: Array<{ key: string; alsoValid: string[] }>;
  judgeError?: string;
}

// Override for a cheaper/different judge model without touching this module.
const JUDGE_MODEL = process.env.POOL_JUDGE_MODEL ?? "anthropic/claude-sonnet-4.6";
const JUDGE_TIMEOUT_MS = 45000;

function clampScore(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : null;
}

/**
 * Score ONE generated exercise: authenticity + level-fit 0-100, plus any
 * single-answer violations. ONE OpenRouter call; never throws.
 */
export async function judgeExercise(exam: Exam, part: PartId, exercise: Exercise): Promise<JudgeResult> {
  const entry = examEntry(exam);
  const examName = entry.display.title;
  const levelDesc = entry.targetDescriptor;

  const prompt =
    `You are a strict examiner auditing ONE AI-generated exam exercise.\n` +
    `Exam: ${examName} (${exam}), part: ${part}. Target level: ${levelDesc}.\n\n` +
    `IMPORTANT calibration: this platform intentionally uses a UNIFIED task format across exams and levels — lower-level Cambridge exams reuse the B2-shaped task set at calibrated difficulty, and question counts, word bands, and task framing are platform configuration. Treat the given task format, question count, and stated word range as FIXED constraints, not defects. Judge whether the CONTENT is authentic and level-true WITHIN this format; never penalize the format itself for differing from the real paper's blueprint.\n\n` +
    `Score two axes 0-100:\n` +
    `- authenticity: would an examiner accept the CONTENT as real exam material — register, topic type, item craft, distractor style for this exam family (within the platform's task format).\n` +
    `- level: vocabulary, syntax, and task difficulty match the target level.\n` +
    `Typical is authentic: real exams test high-frequency collocations, standard transformations, and common answer patterns. Never penalize an item because its answer is common, predictable, or frequently tested — flag the opposite: obscure or niche content a real paper at this level would not test. When in doubt between "too common" and "fine", it is fine.\n\n` +
    `Also list single-answer violations: any choice/gap item where a specific OTHER option is JUST AS correct in context as the marked answer. Most well-formed items are NOT ambiguous; a merely plausible or weaker option is NOT a violation. Default: none.\n\n` +
    `Exercise JSON:\n${JSON.stringify(exercise).slice(0, 9000)}\n\n` +
    `Return strict JSON: {"authenticity": <0-100>, "level": <0-100>, "notes": "<=40 words on the biggest defect, or 'none'", "violations": [{"key": "<item key>", "alsoValid": ["<option>"]}]}`;

  try {
    const parsed = await chatJson<{
      authenticity?: number;
      level?: number;
      notes?: string;
      violations?: Array<{ key?: string; alsoValid?: string[] }>;
    }>({
      prompt,
      model: JUDGE_MODEL,
      temperature: 0.1,
      maxTokens: 500,
      signal: AbortSignal.timeout(JUDGE_TIMEOUT_MS),
    });
    return {
      authenticity: clampScore(parsed.authenticity),
      level: clampScore(parsed.level),
      notes: typeof parsed.notes === "string" ? parsed.notes.slice(0, 400) : "",
      violations: Array.isArray(parsed.violations)
        ? parsed.violations
            .filter((v) => v && typeof v.key === "string")
            .map((v) => ({ key: v.key as string, alsoValid: Array.isArray(v.alsoValid) ? v.alsoValid : [] }))
        : [],
    };
  } catch (error) {
    return {
      authenticity: null,
      level: null,
      notes: "",
      violations: [],
      judgeError: error instanceof Error ? error.message.slice(0, 120) : String(error).slice(0, 120),
    };
  }
}
