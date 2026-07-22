import { chatJson, generationModelFor } from "@/lib/gemini/client";
import { partIdByType, type Exam, type Exercise } from "@/lib/exercises/types";
import {
  describeExerciseItem,
  indexFromKey,
  itemKeysForExercise,
  questionNumberForKey,
} from "@/lib/exercises/itemDetails";
import { listeningSegments } from "@/lib/listening/audioKeys";
import { LANGUAGES } from "@/lib/profile/types";
import { examLanguageName } from "@/lib/exams/registry";

// Per-item explanation: why the correct answer is correct and, when the learner
// was wrong, why their choice was a trap. Generated against the KNOWN correct
// answer (the model is told the answer, so it explains a true fact rather than
// guessing) — that anchoring is the core safeguard against teaching a
// misconception. Level-gated so beginners get shorter, simpler text.

export interface ExplainItem {
  key: string;
  questionNumber: number;
  prompt: string;
  context?: string;
  choices?: string[];
  correctAnswer: string;
  userAnswer: string;
  wasCorrect: boolean;
}

// Parts whose content is fully self-contained in the exercise text (no audio).
const TEXT_EXPLAINABLE: ReadonlySet<Exercise["type"]> = new Set([
  "use_of_english_part1",
  "use_of_english_part2",
  "use_of_english_part3",
  "use_of_english_part4",
  "reading_part5",
  "reading_part6",
  "reading_part7",
  "ielts_reading_tfng",
  "ielts_reading_headings",
  "ielts_reading_completion",
  "dele_reading_matching",
  "dele_reading_gapped",
  "dele_reading_cloze",
  "delf_reading_mcq",
  "delf_reading_matching",
  "goethe_reading_mcq",
  "goethe_reading_matching",
  "toefl_reading_mcq",
]);

// Listening parts get the same treatment but with the audio transcript as the
// passage, so the explanation can point to where in the recording the answer was
// said and why a distractor (an echoed/near-miss word) was tempting.
const LISTENING_EXPLAINABLE: ReadonlySet<Exercise["type"]> = new Set([
  "listening_part1",
  "listening_part2",
  "listening_part3",
  "listening_part4",
  "ielts_listening_completion",
  "ielts_listening_mcq",
  "dele_listening_mcq",
  "dele_listening_matching",
  "delf_listening_mcq",
  "delf_listening_matching",
  "goethe_listening_mcq",
  "goethe_listening_matching",
  "toefl_listening_mcq",
]);

interface LevelConfig {
  cefr: string;
  maxWords: number;
  simple: boolean;
}

function levelConfig(exam: Exam): LevelConfig {
  switch (exam) {
    case "KET":
      return { cefr: "A2", maxWords: 26, simple: true };
    case "PET":
      return { cefr: "B1", maxWords: 32, simple: true };
    case "FCE":
      return { cefr: "B2", maxWords: 42, simple: false };
    case "CAE":
      return { cefr: "C1", maxWords: 52, simple: false };
    case "CPE":
      return { cefr: "C2", maxWords: 55, simple: false };
    // IELTS is band-scored, not CEFR; map to a difficulty band for the
    // explainer's length/vocab gating (writing has no per-item explanations).
    case "IELTS_A":
      return { cefr: "C1", maxWords: 52, simple: false };
    case "IELTS_GT":
      return { cefr: "B2", maxWords: 42, simple: false };
    case "DELE_A1":
      return { cefr: "A1", maxWords: 24, simple: true };
    case "DELE_A2":
      return { cefr: "A2", maxWords: 28, simple: true };
    case "DELE_B1":
      return { cefr: "B1", maxWords: 32, simple: true };
    case "DELE_B2":
      return { cefr: "B2", maxWords: 42, simple: false };
    case "DELE_C1":
      return { cefr: "C1", maxWords: 52, simple: false };
    case "DELE_C2":
      return { cefr: "C2", maxWords: 55, simple: false };
    case "DELF_A1":
      return { cefr: "A1", maxWords: 24, simple: true };
    case "DELF_A2":
      return { cefr: "A2", maxWords: 28, simple: true };
    case "DELF_B1":
      return { cefr: "B1", maxWords: 32, simple: true };
    case "DELF_B2":
      return { cefr: "B2", maxWords: 42, simple: false };
    case "DALF_C1":
      return { cefr: "C1", maxWords: 52, simple: false };
    case "DALF_C2":
      return { cefr: "C2", maxWords: 55, simple: false };
    case "GOETHE_A1":
      return { cefr: "A1", maxWords: 24, simple: true };
    case "GOETHE_A2":
      return { cefr: "A2", maxWords: 28, simple: true };
    case "GOETHE_B1":
      return { cefr: "B1", maxWords: 32, simple: true };
    case "GOETHE_B2":
      return { cefr: "B2", maxWords: 42, simple: false };
    case "GOETHE_C1":
      return { cefr: "C1", maxWords: 52, simple: false };
    case "GOETHE_C2":
      return { cefr: "C2", maxWords: 55, simple: false };
    // TOEFL is section-scored (0-30), not CEFR; map to academic C1 for the
    // explainer's length/vocab gating.
    case "TOEFL":
      return { cefr: "C1", maxWords: 52, simple: false };
  }
}

export function collectExplainItems(
  exercise: Exercise,
  userAnswers: Record<string, string>,
  only?: ReadonlySet<string>,
): ExplainItem[] {
  if (!TEXT_EXPLAINABLE.has(exercise.type)) return [];

  const part = partIdByType[exercise.type];
  const items: ExplainItem[] = [];
  for (const key of itemKeysForExercise(exercise)) {
    if (only && !only.has(key)) continue;
    const details = describeExerciseItem(exercise, key);
    if (!details || !details.correctAnswer) continue;
    const userAnswer = String(userAnswers[key] ?? "").trim();
    items.push({
      key,
      questionNumber: questionNumberForKey(part, key),
      prompt: details.prompt,
      context: details.context,
      choices: details.choices,
      correctAnswer: details.correctAnswer,
      userAnswer,
      wasCorrect:
        userAnswer.length > 0 &&
        userAnswer.toLowerCase() === details.correctAnswer.toLowerCase(),
    });
  }
  return items;
}

// Full audio transcript with speaker roles, extracts labelled when there are
// several. Used as the shared passage for listening explanations.
function fullTranscript(exercise: Exercise): string {
  const segments = listeningSegments(exercise);
  const multi = segments.length > 1;
  return segments
    .map((seg, i) => {
      const roleOf = (id: string) => seg.speakers.find((s) => s.id === id)?.role ?? id;
      const body = seg.lines.map((line) => `${roleOf(line.speakerId)}: ${line.text}`).join("\n");
      return multi ? `[Extract ${i + 1}]\n${body}` : body;
    })
    .join("\n\n");
}

function listeningSegmentLabelForKey(exercise: Exercise, key: string): string | undefined {
  // Part 1 (extractN) and Part 3 / DELE matching (promptN) map item N to extract
  // N; single-recording parts (2/4, mcq) need no per-item pointer.
  if (
    exercise.type === "listening_part1" ||
    exercise.type === "listening_part3" ||
    exercise.type === "dele_listening_matching" ||
    exercise.type === "delf_listening_matching" ||
    exercise.type === "goethe_listening_matching"
  ) {
    return `Extract ${indexFromKey(key)}`;
  }
  return undefined;
}

export function collectListeningExplainItems(
  exercise: Exercise,
  userAnswers: Record<string, string>,
  only?: ReadonlySet<string>,
): ExplainItem[] {
  if (!LISTENING_EXPLAINABLE.has(exercise.type)) return [];

  const part = partIdByType[exercise.type];
  const items: ExplainItem[] = [];
  for (const key of itemKeysForExercise(exercise)) {
    if (only && !only.has(key)) continue;
    const details = describeExerciseItem(exercise, key);
    if (!details || !details.correctAnswer) continue;
    const userAnswer = String(userAnswers[key] ?? "").trim();
    items.push({
      key,
      questionNumber: questionNumberForKey(part, key),
      prompt: details.prompt,
      context: listeningSegmentLabelForKey(exercise, key),
      choices: details.choices,
      correctAnswer: details.correctAnswer,
      userAnswer,
      wasCorrect:
        userAnswer.length > 0 &&
        userAnswer.toLowerCase() === details.correctAnswer.toLowerCase(),
    });
  }
  return items;
}

function explainSignal() {
  const ms = Number(process.env.AI_EXPLAIN_TIMEOUT_MS ?? "9000");
  return AbortSignal.timeout(Number.isFinite(ms) ? ms : 9000);
}

function buildExplainPrompt(
  items: ExplainItem[],
  sharedPassage: string | undefined,
  config: LevelConfig,
  isListening: boolean,
  taughtLanguage: string,
): string {
  const isNonEnglish = taughtLanguage !== "English";
  const itemBlocks = items
    .map((it) => {
      const lines = [
        `- key: ${it.key}`,
        `  question (Q${it.questionNumber}): ${JSON.stringify(it.prompt)}`,
      ];
      if (it.choices && it.choices.length > 0) {
        lines.push(`  options: ${JSON.stringify(it.choices)}`);
      }
      // Include per-item context only when it adds something beyond the shared
      // passage (e.g. a key-word frame, or an "Extract N" pointer for listening).
      if (it.context && it.context !== sharedPassage) {
        lines.push(`  context: ${JSON.stringify(it.context)}`);
      }
      lines.push(`  correctAnswer: ${JSON.stringify(it.correctAnswer)}`);
      lines.push(
        `  learnerAnswer: ${JSON.stringify(it.userAnswer || "(blank)")} (${
          it.wasCorrect ? "correct" : "incorrect"
        })`,
      );
      return lines.join("\n");
    })
    .join("\n");

  return [
    isNonEnglish
      ? `You are a ${taughtLanguage} examiner writing brief review feedback for a learner at ${config.cefr} level. The exercise content and any quoted examples are in ${taughtLanguage} — keep all quoted ${taughtLanguage} text in ${taughtLanguage}; write your explanation prose in English (it may be translated to the learner's own language afterwards).`
      : `You are a Cambridge English examiner writing brief review feedback for a learner at ${config.cefr} level.`,
    "For each item, write ONE explanation that:",
    "- states why the correctAnswer is correct (anchor to the given correctAnswer — it is definitely right; never contradict it),",
    "- if the learner was incorrect and gave a real answer, says in one clause why their answer is wrong or why that distractor is tempting,",
    "- when the learner was correct, briefly confirms the key reason it works.",
    isListening
      ? "This was a LISTENING task; the passage below is the audio transcript. Point to where in the transcript the answer is stated, and when a distractor is wrong note the trap (e.g. the speaker says a word that matches a wrong option, or corrects an earlier statement)."
      : "",
    `Hard limits: at most ${config.maxWords} words per explanation.${
      config.simple
        ? " Use very simple, common vocabulary suitable for a beginner; short sentences."
        : ""
    }`,
    "State only what is certainly true from the material. Do not invent rules or facts. If you are unsure, give a minimal factual note rather than guessing.",
    sharedPassage
      ? `\n${isListening ? "Audio transcript" : "Shared passage"} (applies to every item):\n"""\n${sharedPassage}\n"""`
      : "",
    `\nItems:\n${itemBlocks}`,
    '\nReply with strict JSON only: { "explanations": { "<key>": "<text>", ... } }',
    "Do not wrap in markdown fences.",
  ]
    .filter(Boolean)
    .join("\n");
}

// Translate the explanation map into the learner's native language. Quoted
// English examples that are being TAUGHT stay in English; only the surrounding
// explanation is translated. Degrades to the English text per key on failure.
async function translateExplanations(
  map: Record<string, string>,
  languageLabel: string,
  taughtLanguage: string,
): Promise<Record<string, string>> {
  const entries = Object.entries(map).filter(([, v]) => v.trim().length > 0);
  if (entries.length === 0) return map;

  const block = entries
    .map(([k, v]) => `- key: ${k}\n  text: ${JSON.stringify(v)}`)
    .join("\n");
  const prompt = [
    `Translate each explanation into ${languageLabel}, keeping it natural and equally short.`,
    `Keep any ${taughtLanguage} words or phrases shown in quotes in ${taughtLanguage} — they are the language being taught. Translate only the surrounding explanation.`,
    "Preserve the meaning exactly; do not add or remove information.",
    `Items:\n${block}`,
    '\nReply with strict JSON only: { "translations": { "<key>": "<translated>", ... } }',
    "Do not wrap in markdown fences.",
  ].join("\n");

  try {
    const parsed = await chatJson<{ translations?: Record<string, unknown> }>({
      model: generationModelFor(0),
      prompt,
      temperature: 0.2,
      maxTokens: 1800,
      signal: explainSignal(),
    });
    const t = parsed.translations ?? {};
    const out: Record<string, string> = {};
    for (const [k, v] of entries) {
      const tr = t[k];
      out[k] = typeof tr === "string" && tr.trim().length > 0 ? tr.trim() : v;
    }
    return out;
  } catch (error) {
    // Degrade to the English explanations on any translation failure, but log
    // so a translation-step failure is distinguishable from a generation failure
    // in the server logs (both otherwise produce the same empty/English result).
    console.error("[aiExplain] translation failed, keeping English", {
      targetLanguage: languageLabel,
      taughtLanguage,
      keyCount: entries.length,
      stage: "translate",
      message: error instanceof Error ? error.message : String(error),
    });
    return map;
  }
}

/**
 * Generate per-item explanations for a graded exercise. Best-effort: returns an
 * empty map on any failure so a submit never breaks. Keyed by item key. When
 * `targetLanguage` (an ISO code) is a non-English language, the explanations are
 * translated into it, degrading to English on failure.
 */
export async function generateExplanations(
  exercise: Exercise,
  userAnswers: Record<string, string>,
  only?: ReadonlySet<string>,
  targetLanguage?: string,
): Promise<Record<string, string>> {
  if (process.env.DISABLE_AI_EXPLAIN === "1") return {};

  const isListening = LISTENING_EXPLAINABLE.has(exercise.type);
  const items = isListening
    ? collectListeningExplainItems(exercise, userAnswers, only)
    : collectExplainItems(exercise, userAnswers, only);
  if (items.length === 0) return {};

  const config = levelConfig(exercise.exam);
  const taughtLanguage = examLanguageName(exercise.exam);
  const sharedPassage = isListening
    ? fullTranscript(exercise)
    : (exercise as { text?: string }).text;
  const prompt = buildExplainPrompt(items, sharedPassage, config, isListening, taughtLanguage);

  try {
    const parsed = await chatJson<{ explanations?: Record<string, unknown> }>({
      model: generationModelFor(0),
      prompt,
      temperature: 0.2,
      maxTokens: 1600,
      signal: explainSignal(),
    });
    const raw = parsed.explanations ?? {};
    const out: Record<string, string> = {};
    for (const it of items) {
      const text = raw[it.key];
      if (typeof text === "string" && text.trim().length > 0) {
        out[it.key] = text.trim();
      }
    }

    // The AI returned valid JSON but matched none of the expected item keys —
    // the most likely cause of "no explanations" for a given part (e.g. the
    // model emitted q-1/q_1 instead of q1). Log so it surfaces instead of the
    // empty map vanishing silently into the review page.
    if (items.length > 0 && Object.keys(out).length === 0) {
      console.error("[aiExplain] empty response — no item keys matched", {
        exam: exercise.exam,
        exerciseType: exercise.type,
        itemCount: items.length,
        expectedKeys: items.map((it) => it.key),
        rawKeys: Object.keys(raw),
        stage: "empty-response",
      });
    }

    if (targetLanguage && targetLanguage !== "en" && Object.keys(out).length > 0) {
      const label = LANGUAGES.find((l) => l.code === targetLanguage)?.label ?? targetLanguage;
      return translateExplanations(out, label, taughtLanguage);
    }
    return out;
  } catch (error) {
    // A submit must never break on an explainer failure (timeout, HTTP error,
    // malformed JSON) — degrade to no explanations. But log it so the failure
    // is visible: every sibling AI module ([gradeWriting], [verifyGeneratedKey],
    // [similarMistakeDrill]) logs; the explainer used to swallow silently, which
    // hid exactly the "Goethe has no explanations" symptom.
    console.error("[aiExplain] generation failed", {
      exam: exercise.exam,
      exerciseType: exercise.type,
      itemCount: items.length,
      taughtLanguage,
      stage: "generate",
      message: error instanceof Error ? error.message : String(error),
    });
    return {};
  }
}
