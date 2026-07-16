import { chatJson, generationModelFor, OpenRouterError } from "@/lib/gemini/client";
import { buildPrompt, keyWordBand } from "@/lib/gemini/prompts";
import { collectKeyCheckItems, verifyGeneratedKey } from "@/lib/exercises/aiCheck";
import { examLanguage } from "@/lib/exams/registry";
import { buildFallbackExercise } from "@/lib/exercises/fallbacks";
import { exerciseSchema, type Exam, type Exercise, type PartId } from "@/lib/exercises/types";
import {
  WRITING_GENRES,
  WRITING_WORD_RANGE,
  isWritingPart,
  writingAllowedGenres,
  writingExamSpec,
  type WritingGenre,
  type WritingPartId,
} from "@/lib/exercises/writing";
import { cleanWritingText } from "@/lib/exercises/writingBrief";

interface GenerateParams {
  exam: Exam;
  part: PartId;
  excludeTitles: string[];
  excludeTopics: string[];
  genre?: WritingGenre;
  // Instant Item Bank tag-steered refill (KTD1): optional grammar/vocab tags
  // to bias content toward, when the pool refiller has a weak-tag signal.
  // Absent/empty ⇒ buildPrompt's output is byte-identical to before.
  focusTags?: string[];
  teacherGuidance?: string;
}

// `minMs` raises the floor for unusually large payloads (TOEFL integrated
// writing emits a passage + lecture + relations, far bigger than a normal item),
// mirroring the listening generators' dedicated longer budget. The global env
// override still wins when it is set higher.
export function generationSignal(minMs = 0) {
  const envMs = Number(process.env.AI_GENERATION_TIMEOUT_MS ?? "35000");
  const base = Number.isFinite(envMs) && envMs > 0 ? envMs : 35000;
  return AbortSignal.timeout(Math.max(base, minMs));
}

// Parts whose items live or die on fine single-word distinctions (collocation,
// fixed phrases, transformations). A blind Sonnet-judged bake-off scored the
// fast model's part1 at 31/100 (duplicate options, non-unique keys) vs haiku's
// 84, and its DELE cloze at 62 (one wrong key + a typo) vs 81 — so this family
// keeps the default strict model. Reading MC / gapped / matching / listening /
// writing scored equal or better on the fast model (82v79, 82v71, 88v61) and
// use it via generationModelFor.
const STRICT_MODEL_PARTS: ReadonlySet<PartId> = new Set([
  "part1",
  "part2",
  "part3",
  "part4",
  "dele_reading_cloze",
]);

function stricterSuffix(attempt: number) {
  if (attempt === 1) {
    return "\nFollow the JSON contract exactly. Do not omit required fields.";
  }
  return "\nOutput strictly valid JSON with exact key names, exact discriminator values, and exact item counts.";
}

const exerciseTypeByPart: Record<PartId, Exercise["type"]> = {
  part1: "use_of_english_part1",
  part2: "use_of_english_part2",
  part3: "use_of_english_part3",
  part4: "use_of_english_part4",
  part5: "reading_part5",
  part6: "reading_part6",
  part7: "reading_part7",
  ielts_reading_tfng: "ielts_reading_tfng",
  ielts_reading_headings: "ielts_reading_headings",
  ielts_reading_completion: "ielts_reading_completion",
  writing_part1: "writing_part1",
  writing_part2: "writing_part2",
  listening_part1: "listening_part1",
  // Listening + speaking parts bypass this generic generator (own paths in
  // lib/listening and lib/speaking), but the Record<PartId> map stays exhaustive.
  listening_part2: "listening_part2",
  listening_part3: "listening_part3",
  listening_part4: "listening_part4",
  ielts_listening_completion: "ielts_listening_completion",
  ielts_listening_mcq: "ielts_listening_mcq",
  speaking_part1: "speaking_part1",
  speaking_part2: "speaking_part2",
  speaking_part3: "speaking_part3",
  speaking_part4: "speaking_part4",
  ielts_speaking_part1: "ielts_speaking_part1",
  ielts_speaking_part2: "ielts_speaking_part2",
  ielts_speaking_part3: "ielts_speaking_part3",
  dele_reading_matching: "dele_reading_matching",
  dele_reading_gapped: "dele_reading_gapped",
  dele_reading_cloze: "dele_reading_cloze",
  dele_listening_mcq: "dele_listening_mcq",
  dele_listening_matching: "dele_listening_matching",
  dele_speaking_monologo: "dele_speaking_monologo",
  dele_speaking_photo: "dele_speaking_photo",
  delf_reading_mcq: "delf_reading_mcq",
  delf_reading_matching: "delf_reading_matching",
  delf_listening_mcq: "delf_listening_mcq",
  delf_listening_matching: "delf_listening_matching",
  delf_speaking_monologue: "delf_speaking_monologue",
  delf_speaking_interaction: "delf_speaking_interaction",
  goethe_reading_mcq: "goethe_reading_mcq",
  goethe_reading_matching: "goethe_reading_matching",
  goethe_listening_mcq: "goethe_listening_mcq",
  goethe_listening_matching: "goethe_listening_matching",
  goethe_speaking_monolog: "goethe_speaking_monolog",
  goethe_speaking_interaction: "goethe_speaking_interaction",
  toefl_reading_mcq: "toefl_reading_mcq",
  toefl_listening_mcq: "toefl_listening_mcq",
  toefl_speaking_independent: "toefl_speaking_independent",
  toefl_speaking_integrated: "toefl_speaking_integrated",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
function romanNumeral(n: number): string {
  return ROMAN[n - 1] ?? String(n);
}

function orderKey(key: string) {
  const match = key.match(/\d+/);
  return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
}

function toArray(value: unknown): unknown {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return value;

  if (
    getField(value, ["prompt", "question", "stem", "statement"]) !== undefined ||
    getField(value, ["options", "choices"]) !== undefined ||
    getField(value, ["correctAnswer", "correct", "answer"]) !== undefined
  ) {
    return [value];
  }

  for (const key of [
    "items",
    "item",
    "questions",
    "question",
    "prompts",
    "prompt",
    "lines",
    "line",
    "texts",
    "paragraphs",
    "paragraph",
  ]) {
    if (key in value) return toArray(value[key]);
  }

  return Object.entries(value)
    .sort(([a], [b]) => orderKey(a) - orderKey(b) || a.localeCompare(b))
    .map(([, item]) => item);
}

function getField(record: Record<string, unknown>, names: string[]): unknown {
  const lowerNames = new Set(names.map((name) => name.toLowerCase()));
  for (const [key, value] of Object.entries(record)) {
    const normalizedKey = key.replace(/[\s_-]/g, "").toLowerCase();
    if (lowerNames.has(normalizedKey)) return value;
  }
  return undefined;
}

function normalizeOptions(value: unknown): unknown {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return value;

  const nested = getField(value, ["options", "option", "choices", "choice", "answers", "answer"]);
  if (nested !== undefined && nested !== value) return normalizeOptions(nested);

  return Object.entries(value)
    .sort(([a], [b]) => orderKey(a) - orderKey(b) || a.localeCompare(b))
    .map(([, item]) => item);
}

function normalizeOptionList(value: unknown): string[] | unknown {
  const options = normalizeOptions(value);
  if (!Array.isArray(options)) return options;

  return options.map((option) => {
    if (typeof option === "string") return option;
    if (!isRecord(option)) return String(option ?? "");

    const text =
      getField(option, ["text", "option", "content", "value", "answer", "label"]) ?? option;
    return typeof text === "string" ? text : JSON.stringify(text);
  });
}

function findCollection(root: Record<string, unknown>, names: string[]): unknown {
  return getField(root, names);
}

function isQuestionLike(value: unknown): value is Record<string, unknown> {
  return (
    isRecord(value) &&
    (getField(value, ["prompt", "question", "stem", "statement", "text"]) !== undefined ||
      getField(value, ["options", "choices"]) !== undefined ||
      getField(value, ["correctAnswer", "correct", "answer"]) !== undefined)
  );
}

function collectQuestionLike(root: Record<string, unknown>): unknown[] {
  return Object.entries(root)
    .filter(
      ([key, value]) =>
        /^(q|question|item)[\s_-]?\d+$/i.test(key) || isQuestionLike(value),
    )
    .sort(([a], [b]) => orderKey(a) - orderKey(b) || a.localeCompare(b))
    .map(([, value]) => value)
    .filter(isQuestionLike);
}

function normalizeQuestion(value: unknown, index: number): unknown {
  if (!isRecord(value)) return value;

  const options = normalizeOptionList(
    getField(value, ["options", "option", "choices", "choice", "answers", "answerOptions"]) ??
      value.options,
  );
  let correctAnswer =
    getField(value, ["correctAnswer", "correct", "answer", "correctOption", "correctChoice"]) ??
    value.correctAnswer;
  const prompt =
    getField(value, ["prompt", "question", "stem", "text", "statement"]) ?? value.prompt;
  const id = getField(value, ["id", "number", "questionNumber"]) ?? `q${index + 1}`;
  const promptText =
    typeof prompt === "string"
      ? prompt
      : typeof id === "string" && !/^(q|question|item)?\d+$/i.test(id.trim())
        ? id
        : undefined;

  if (Array.isArray(options) && typeof correctAnswer === "string") {
    const label = correctAnswer.trim().toUpperCase();
    const labelIndex = ["A", "B", "C", "D"].indexOf(label);
    if (labelIndex >= 0 && typeof options[labelIndex] === "string") {
      correctAnswer = options[labelIndex];
    }
  }

  return {
    ...value,
    id: String(id),
    prompt: promptText,
    options: Array.isArray(options) ? options.slice(0, 4) : options,
    correctAnswer: typeof correctAnswer === "string" ? correctAnswer : String(correctAnswer ?? ""),
  };
}

function authoritativeGenre(exam: Exam, part: WritingPartId, requested?: WritingGenre) {
  const fixedGenre = writingExamSpec(exam, part).fixedGenre;
  if (fixedGenre) return fixedGenre;
  const allowed = writingAllowedGenres(exam, part);
  if (requested && allowed.includes(requested)) return requested;
  return allowed[0];
}

function normalizeWordRange(exam: Exam, part: WritingPartId): [number, number] {
  return WRITING_WORD_RANGE[exam][part];
}

function normalizeSourceTexts(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const cleaned = value
    .map((entry, index) => {
      if (!isRecord(entry)) return null;
      const id = String(
        getField(entry, ["id", "label", "name"]) ?? String.fromCharCode(65 + index),
      );
      const content = cleanWritingText(String(getField(entry, ["content", "text", "body"]) ?? ""));
      if (!content.trim()) return null;
      return { id, content };
    })
    .filter((entry): entry is { id: string; content: string } => Boolean(entry));
  return cleaned.length > 0 ? cleaned : undefined;
}

function normalizeStringList(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const cleaned = value.map((entry) => cleanWritingText(String(entry ?? ""))).filter(Boolean);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function normalizeGeneratedPayload(
  payload: unknown,
  exam: Exam,
  part: PartId,
  genre?: WritingGenre,
): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const normalized: Record<string, unknown> = {
    ...root,
    // The route the user selected is authoritative; keep validating all generated content.
    type: exerciseTypeByPart[part],
    exam,
  };

  if (part === "part3") {
    normalized.lines = toArray(findCollection(normalized, ["lines", "line"]) ?? normalized.lines);
  }

  if (part === "part4") {
    normalized.items = toArray(findCollection(normalized, ["items", "item", "transformations"]) ?? normalized.items);
    // The band is a property of the EXAM (one band per paper, e.g. FCE 2-5).
    // The model tends to invent its own narrower wordLimit (e.g. [3,3]) and
    // then violate it — pin every item to the real exam band.
    const band = keyWordBand(exam);
    if (Array.isArray(normalized.items)) {
      normalized.items = normalized.items.map((item) =>
        isRecord(item) ? repairPart4Boundary({ ...item, wordLimit: band }, band) : item,
      );
    }
  }

  if (
    part === "part5" ||
    part === "delf_reading_mcq" ||
    part === "goethe_reading_mcq" ||
    part === "toefl_reading_mcq"
  ) {
    // TOEFL reading has 10 questions; the Cambridge/DELF/Goethe MCQ has 6.
    const questionCount = part === "toefl_reading_mcq" ? 10 : 6;
    normalized.questions = toArray(
      findCollection(normalized, [
        "questions",
        "question",
        "items",
        "item",
        "multipleChoiceQuestions",
        "readingQuestions",
      ]) ?? normalized.questions,
    );
    if (!Array.isArray(normalized.questions)) {
      normalized.questions = collectQuestionLike(normalized);
    }
    if (Array.isArray(normalized.questions)) {
      normalized.questions = normalized.questions
        .filter(isQuestionLike)
        .map(normalizeQuestion)
        .slice(0, questionCount);
    }
  }

  if (part === "part6") {
    normalized.paragraphs = toArray(
      findCollection(normalized, ["paragraphs", "paragraph", "choices", "options"]) ??
        normalized.paragraphs,
    );
    normalized.correctOrder = toArray(
      findCollection(normalized, ["correctOrder", "order", "answers", "answerKey"]) ??
        normalized.correctOrder,
    );
  }

  if (
    part === "part7" ||
    part === "dele_reading_matching" ||
    part === "delf_reading_matching" ||
    part === "goethe_reading_matching"
  ) {
    normalized.texts = toArray(findCollection(normalized, ["texts", "text", "sections"]) ?? normalized.texts);
    normalized.prompts = toArray(
      findCollection(normalized, ["prompts", "prompt", "questions", "statements"]) ??
        normalized.prompts,
    );
  }

  if (part === "dele_reading_gapped") {
    normalized.paragraphs = toArray(
      findCollection(normalized, ["paragraphs", "paragraph", "choices", "options"]) ??
        normalized.paragraphs,
    );
    normalized.correctOrder = toArray(
      findCollection(normalized, ["correctOrder", "order", "answers", "answerKey"]) ??
        normalized.correctOrder,
    );
  }

  if (part === "ielts_reading_tfng") {
    const statements = toArray(
      findCollection(normalized, ["statements", "statement", "questions", "items"]) ??
        normalized.statements,
    );
    if (Array.isArray(statements)) {
      normalized.statements = statements.map((entry, index) => {
        if (!isRecord(entry)) return entry;
        const text = getField(entry, ["text", "statement", "prompt", "question"]) ?? entry.text;
        const rawVerdict =
          getField(entry, ["correctAnswer", "answer", "verdict", "correct", "value"]) ??
          entry.correctAnswer;
        // Canonicalise the verdict to the exact enum casing; leave anything that
        // doesn't map (e.g. "Yes"/"No") untouched so Zod rejects it and the retry
        // loop regenerates (KTD2 — the scorer keys on these exact strings).
        let verdict: unknown = rawVerdict;
        if (typeof rawVerdict === "string") {
          const v = rawVerdict.trim().toLowerCase().replace(/\s+/g, "");
          verdict =
            v === "true"
              ? "True"
              : v === "false"
                ? "False"
                : v === "notgiven" || v === "ng"
                  ? "Not Given"
                  : rawVerdict;
        }
        return {
          id: String(getField(entry, ["id"]) ?? `s${index + 1}`),
          text: typeof text === "string" ? text : String(text ?? ""),
          correctAnswer: verdict,
        };
      });
    }
  }

  if (part === "ielts_reading_headings") {
    const paragraphs = toArray(
      findCollection(normalized, ["paragraphs", "paragraph", "sections"]) ?? normalized.paragraphs,
    );
    if (Array.isArray(paragraphs)) {
      normalized.paragraphs = paragraphs.map((entry, index) => {
        if (!isRecord(entry)) return entry;
        const content = getField(entry, ["content", "text", "paragraph"]) ?? entry.content;
        const correctHeading =
          getField(entry, ["correctHeading", "heading", "answer", "correct"]) ?? entry.correctHeading;
        return {
          id: String(getField(entry, ["id"]) ?? `p${index + 1}`),
          content: typeof content === "string" ? content : String(content ?? ""),
          correctHeading: String(correctHeading ?? ""),
        };
      });
    }
    const headings = toArray(
      findCollection(normalized, ["headings", "heading", "options"]) ?? normalized.headings,
    );
    if (Array.isArray(headings)) {
      normalized.headings = headings.map((entry, index) => {
        if (typeof entry === "string") {
          return { id: romanNumeral(index + 1), text: entry };
        }
        if (!isRecord(entry)) return entry;
        const text = getField(entry, ["text", "heading", "label", "content"]) ?? entry.text;
        return {
          id: String(getField(entry, ["id", "label", "letter"]) ?? romanNumeral(index + 1)),
          text: typeof text === "string" ? text : String(text ?? ""),
        };
      });
    }
  }

  if (part === "ielts_reading_completion") {
    if (normalized.wordLimit !== undefined) {
      const n = Number(normalized.wordLimit);
      normalized.wordLimit = Number.isFinite(n) ? Math.min(3, Math.max(1, Math.round(n))) : 2;
    } else {
      normalized.wordLimit = 2;
    }
    const completionItems = toArray(
      findCollection(normalized, ["items", "item", "notes", "questions", "gaps"]) ?? normalized.items,
    );
    if (Array.isArray(completionItems)) {
      normalized.items = completionItems.map((entry, index) => {
        if (!isRecord(entry)) return entry;
        const answer = getField(entry, ["answer", "correctAnswer", "correct"]) ?? entry.answer;
        return {
          id: String(getField(entry, ["id"]) ?? `g${index + 1}`),
          textBefore: String(getField(entry, ["textBefore", "before"]) ?? entry.textBefore ?? ""),
          textAfter: String(getField(entry, ["textAfter", "after"]) ?? entry.textAfter ?? ""),
          answer: typeof answer === "string" ? answer : String(answer ?? ""),
        };
      });
    }
  }

  if (isWritingPart(part)) {
    const writingPart = part as WritingPartId;
    normalized.genre = authoritativeGenre(exam, writingPart, genre);
    normalized.wordRange = normalizeWordRange(exam, writingPart);
    normalized.prompt = cleanWritingText(String(normalized.prompt ?? ""));
    normalized.taskTitle = cleanWritingText(String(normalized.taskTitle ?? ""));
    normalized.taskContext = cleanWritingText(String(normalized.taskContext ?? ""));
    normalized.finalInstruction = cleanWritingText(String(normalized.finalInstruction ?? ""));

    if (!normalized.taskTitle) delete normalized.taskTitle;
    if (!normalized.taskContext) delete normalized.taskContext;
    if (!normalized.finalInstruction) delete normalized.finalInstruction;

    const taskPoints = normalizeStringList(normalized.taskPoints);
    if (taskPoints) normalized.taskPoints = taskPoints;
    else delete normalized.taskPoints;

    const picturePrompts = normalizeStringList(normalized.picturePrompts);
    if (exam === "KET" && writingPart === "writing_part2" && picturePrompts) {
      normalized.picturePrompts = picturePrompts.slice(0, 3);
    } else {
      delete normalized.picturePrompts;
    }

    const cleanedSources = normalizeSourceTexts(normalized.sourceTexts);
    if (writingPart === "writing_part1" && exam === "CPE" && normalized.genre === "discursive_essay") {
      normalized.sourceTexts = cleanedSources ?? [];
    } else if (cleanedSources) {
      normalized.sourceTexts = cleanedSources;
    } else {
      delete normalized.sourceTexts;
    }

    // Chart data belongs only to IELTS Academic Task 1 (chart_description).
    if (writingPart !== "writing_part1" || normalized.genre !== "chart_description") {
      delete normalized.chartSpec;
    }

    // The read+listen lecture belongs only to TOEFL integrated writing
    // (integrated_summary); strip a stray one so it can't hijack another brief.
    if (writingPart !== "writing_part1" || normalized.genre !== "integrated_summary") {
      delete normalized.integratedSource;
    }
  }

  return normalized;
}

function containsGapToken(value: string) {
  return /(\[gap\d+\]|\(gap\d+\)|\{gap\d+\}|<gap\d+>|\bgap\d+\b)/i.test(value);
}

function answerInOptions(answer: string, options: string[]): boolean {
  const norm = (v: string) => v.trim().replace(/\s+/g, " ").toLowerCase();
  return options.some((option) => norm(option) === norm(answer));
}

export function validatePartShape(exercise: Exercise) {
  if (exercise.type === "reading_part5" && containsGapToken(exercise.text)) {
    throw new Error("Part 5 reading text must not contain gap placeholders.");
  }

  if (exercise.type === "ielts_reading_tfng") {
    // Zod already guarantees 7 statements and the verdict enum. Guard the passage
    // (it must read as prose, never a gapped cloze) and a degenerate all-one-verdict
    // key (a single-verdict set is a generation failure, not a real T/F/NG task).
    if (containsGapToken(exercise.passage)) {
      throw new Error("IELTS True/False/Not Given passage must not contain gap placeholders.");
    }
    const verdicts = new Set(exercise.statements.map((s) => s.correctAnswer));
    if (verdicts.size < 2) {
      throw new Error("IELTS True/False/Not Given key must use at least two different verdicts.");
    }
  }

  if (exercise.type === "ielts_reading_headings") {
    const headingIds = new Set(exercise.headings.map((h) => h.id));
    // Duplicate heading texts would make the key-check re-key's text→id
    // mapping ambiguous (first-match picks an arbitrary id).
    const headingTexts = new Set(exercise.headings.map((h) => h.text.trim().toLowerCase()));
    if (headingTexts.size !== exercise.headings.length) {
      throw new Error("Matching Headings: heading texts must be unique.");
    }
    if (exercise.headings.length <= exercise.paragraphs.length) {
      throw new Error("Matching Headings must offer more headings than paragraphs (distractors).");
    }
    const used = new Set<string>();
    for (const paragraph of exercise.paragraphs) {
      if (!headingIds.has(paragraph.correctHeading)) {
        throw new Error(`Matching Headings: paragraph ${paragraph.id} maps to a non-existent heading.`);
      }
      if (used.has(paragraph.correctHeading)) {
        throw new Error("Matching Headings: each heading may be the correct answer for only one paragraph.");
      }
      used.add(paragraph.correctHeading);
    }
    if (used.size >= exercise.headings.length) {
      throw new Error("Matching Headings must leave at least one heading unused as a distractor.");
    }
  }

  if (exercise.type === "ielts_reading_completion") {
    if (containsGapToken(exercise.passage)) {
      throw new Error("IELTS Reading completion passage must not contain gap placeholders.");
    }
    const haystack = exercise.passage.toLowerCase();
    exercise.items.forEach((item, index) => {
      const words = item.answer.trim().split(/\s+/).filter(Boolean);
      if (words.length > exercise.wordLimit) {
        throw new Error(
          `Completion item ${index + 1}: answer "${item.answer}" exceeds the ${exercise.wordLimit}-word limit.`,
        );
      }
      if (!haystack.includes(item.answer.trim().toLowerCase())) {
        throw new Error(
          `Completion item ${index + 1}: answer "${item.answer}" does not appear verbatim in the passage.`,
        );
      }
    });
  }

  // Deterministic answer-key sanity checks (no AI cost). A key that is not even
  // among its own options, or a transformation that breaks the word/key-word
  // rule, is objectively wrong — reject it so the retry loop regenerates.
  if (exercise.type === "use_of_english_part1") {
    for (let i = 1; i <= 8; i += 1) {
      const key = `gap${i}`;
      const answer = exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
      const options = exercise.options[key as keyof typeof exercise.options];
      if (!answerInOptions(answer, options)) {
        throw new Error(`Part 1 ${key}: the correct answer is not one of its options.`);
      }
      const normalizedOptions = options.map((option) => option.trim().toLowerCase());
      if (new Set(normalizedOptions).size !== normalizedOptions.length) {
        throw new Error(`Part 1 ${key}: options contain a duplicate.`);
      }
    }
  }

  // Word formation: each answer must be a single word that actually differs
  // from its base word — "PRACTICE -> practice" is a degenerate non-item.
  if (exercise.type === "use_of_english_part3") {
    for (let i = 1; i <= 8; i += 1) {
      const key = `gap${i}`;
      const answer = exercise.correctAnswers[key as keyof typeof exercise.correctAnswers].trim();
      const base = exercise.baseWords[key as keyof typeof exercise.baseWords].trim();
      if (/\s/.test(answer)) {
        throw new Error(`Part 3 ${key}: answer "${answer}" must be a single word.`);
      }
      if (answer.toLowerCase() === base.toLowerCase()) {
        throw new Error(`Part 3 ${key}: answer "${answer}" is the base word unchanged.`);
      }
    }
  }

  if (
    exercise.type === "reading_part5" ||
    exercise.type === "delf_reading_mcq" ||
    exercise.type === "goethe_reading_mcq" ||
    exercise.type === "toefl_reading_mcq"
  ) {
    exercise.questions.forEach((question, index) => {
      if (!answerInOptions(question.correctAnswer, question.options)) {
        throw new Error(`Reading MC question ${index + 1}: the correct answer is not one of its options.`);
      }
    });
  }

  if (exercise.type === "use_of_english_part4") {
    exercise.items.forEach((item, index) => {
      const words = item.correctAnswer.trim().split(/\s+/).filter(Boolean);
      const [min, max] = item.wordLimit;
      // Cambridge counts contractions as their expanded form ("doesn't enjoy"
      // = does not enjoy = 3 words). Accept the answer when EITHER the naive
      // or the expanded count is in band — tolerant, never newly rejecting.
      const expanded =
        words.length +
        words.reduce((n, w) => n + (/(n't|'(?:ll|re|ve|m|d))$/i.test(w) ? 1 : 0), 0);
      const inBand = (n: number) => n >= min && n <= max;
      if (!inBand(words.length) && !inBand(expanded)) {
        throw new Error(
          `Part 4 item ${index + 1}: answer "${item.correctAnswer}" has ${words.length} words, outside the ${min}-${max} limit.`,
        );
      }
      const keyWord = item.keyWord.trim().toLowerCase();
      const usesKeyWord = words.some(
        (word) => word.replace(/[^\p{L}'-]/gu, "").toLowerCase() === keyWord,
      );
      if (keyWord && !usesKeyWord) {
        throw new Error(
          `Part 4 item ${index + 1}: answer must use the key word "${item.keyWord}" unchanged.`,
        );
      }
    });
  }

  if (
    exercise.type === "reading_part7" &&
    exercise.texts.some((text) => containsGapToken(text.content))
  ) {
    throw new Error("Part 7 matching texts must not contain gap placeholders.");
  }

  // DELE/DELF Reading matching: like part7, the source texts must be complete
  // prose (the matching task has no gaps), and every statement must map to a real text.
  if (
    exercise.type === "dele_reading_matching" ||
    exercise.type === "delf_reading_matching" ||
    exercise.type === "goethe_reading_matching"
  ) {
    if (exercise.texts.some((text) => containsGapToken(text.content))) {
      throw new Error("Matching texts must not contain gap placeholders.");
    }
    const textIds = new Set(exercise.texts.map((text) => text.id));
    // Duplicate text contents would make the key-check re-key's content→id
    // mapping ambiguous (first-match picks an arbitrary id).
    const textContents = new Set(exercise.texts.map((text) => text.content.trim().toLowerCase()));
    if (textContents.size !== exercise.texts.length) {
      throw new Error("Matching texts must be unique.");
    }
    exercise.prompts.forEach((prompt, index) => {
      if (!textIds.has(prompt.correctTextId)) {
        throw new Error(`Matching statement ${index + 1} maps to a non-existent text id.`);
      }
    });
  }

  // DELE Reading cloze: like part1, each correct answer must be one of its options.
  if (exercise.type === "dele_reading_cloze") {
    for (let i = 1; i <= 8; i += 1) {
      const key = `gap${i}`;
      const answer = exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
      const options = exercise.options[key as keyof typeof exercise.options];
      if (!answerInOptions(answer, options)) {
        throw new Error(`DELE cloze ${key}: the correct answer is not one of its options.`);
      }
      const normalizedOptions = options.map((option) => option.trim().toLowerCase());
      if (new Set(normalizedOptions).size !== normalizedOptions.length) {
        throw new Error(`DELE cloze ${key}: options contain a duplicate.`);
      }
    }
  }

  if (
    (exercise.type === "writing_part1" || exercise.type === "writing_part2") &&
    containsGapToken(exercise.prompt)
  ) {
    throw new Error("Writing prompts must not contain gap placeholders.");
  }

  if (
    exercise.type === "writing_part1" &&
    exercise.exam === "CPE" &&
    exercise.genre === "discursive_essay" &&
    (!exercise.sourceTexts || exercise.sourceTexts.length < 2)
  ) {
    throw new Error("CPE Writing Part 1 must include two source texts.");
  }

  if (
    exercise.type === "writing_part2" &&
    exercise.exam === "KET" &&
    (!exercise.picturePrompts || exercise.picturePrompts.length < 3)
  ) {
    throw new Error("A2 Key Writing Part 7 must include three picture prompt descriptions.");
  }

  // IELTS Academic Task 1: the chart must be present and internally consistent
  // (every series aligns 1:1 with the categories) so it renders and the grader
  // has known ground truth to mark the description against.
  if (exercise.type === "writing_part1" && exercise.genre === "chart_description") {
    const chart = exercise.chartSpec;
    if (!chart) {
      throw new Error("IELTS Academic Task 1 must include chartSpec data.");
    }
    if (chart.series.length === 0 || chart.series.every((s) => s.values.length === 0)) {
      throw new Error("chartSpec must contain at least one data series with values.");
    }
    for (const series of chart.series) {
      if (series.values.length !== chart.categories.length) {
        throw new Error("chartSpec series values must align 1:1 with categories.");
      }
    }
  }

  // TOEFL integrated writing: the reading passage + audio lecture + ground-truth
  // relations must be present (and the lecture must respond to >=2 reading points)
  // or the task is unanswerable. integratedSource is schema-optional, so guard it
  // here the same way chart_description guards chartSpec — a miss throws and the
  // retry loop regenerates rather than shipping a blank task.
  if (exercise.type === "writing_part1" && exercise.genre === "integrated_summary") {
    const source = exercise.integratedSource;
    if (!source) {
      throw new Error("TOEFL integrated writing must include integratedSource (passage + lecture + relations).");
    }
    if (source.relations.length < 2) {
      throw new Error("TOEFL integrated writing must pair the lecture with at least two reading points.");
    }
  }
}

// The model often writes a CORRECT Part 4 transformation but draws the gap
// boundary badly: "I cannot [afford] to buy it" fails a 2-5 band even though
// the sentence is fine. The boundary is ours to draw, so move whole words
// between the fragments and the answer until the count is in band — the
// completed sentence (start + answer + end) stays byte-identical, only the
// split changes. Unrepairable items are returned unchanged and rejected by
// validatePartShape as before.
function repairPart4Boundary(
  item: Record<string, unknown>,
  band: [number, number],
): Record<string, unknown> {
  if (
    typeof item.correctAnswer !== "string" ||
    typeof item.startFragment !== "string" ||
    typeof item.endFragment !== "string" ||
    typeof item.keyWord !== "string"
  ) {
    return item;
  }
  const keyWord = item.keyWord.trim().toLowerCase();
  const start = item.startFragment.trim().split(/\s+/).filter(Boolean);
  const end = item.endFragment.trim().split(/\s+/).filter(Boolean);
  const answer = item.correctAnswer.trim().split(/\s+/).filter(Boolean);
  if (answer.length === 0 || !keyWord) return item;
  const [min, max] = band;
  const isKey = (word: string) => word.replace(/[^\p{L}'-]/gu, "").toLowerCase() === keyWord;
  let guard = 24;
  while (answer.length < min && (end.length > 0 || start.length > 0) && guard-- > 0) {
    if (end.length > 0) answer.push(end.shift() as string);
    else answer.unshift(start.pop() as string);
  }
  while (answer.length > max && guard-- > 0) {
    if (!isKey(answer[answer.length - 1])) end.unshift(answer.pop() as string);
    else if (!isKey(answer[0])) start.push(answer.shift() as string);
    else break;
  }
  if (answer.length < min || answer.length > max) return item;
  return {
    ...item,
    startFragment: start.join(" "),
    endFragment: end.join(" "),
    correctAnswer: answer.join(" "),
  };
}

// A timeout means the model call exceeded the (generous) budget — retrying with
// the same budget just doubles the user's wait and rarely succeeds, so we stop
// the retry loop instead of running a second full-length attempt.
function isTimeoutAbort(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "TimeoutError" || error.name === "AbortError") return true;
  return /aborted|timed?\s*out/i.test(error.message);
}

// Applies a checker-supplied correction to a single MC item's marked key.
// Returns the repaired exercise, or null when this exercise/key can't be
// re-keyed locally (no options, or the correction isn't among them) — the
// caller then falls back to regenerating.
export function applyKeyCorrection(exercise: Exercise, key: string, correction: string): Exercise | null {
  const index = Number(/(\d+)$/.exec(key)?.[1] ?? "0") - 1;
  switch (exercise.type) {
    case "use_of_english_part1":
    case "dele_reading_cloze": {
      const gap = key as keyof typeof exercise.options;
      const options = exercise.options[gap];
      if (!options?.includes(correction)) return null;
      return {
        ...exercise,
        correctAnswers: { ...exercise.correctAnswers, [gap]: correction },
      };
    }
    case "reading_part5":
    case "toefl_reading_mcq":
    case "delf_reading_mcq":
    case "goethe_reading_mcq": {
      const question = exercise.questions[index];
      if (!question?.options.includes(correction)) return null;
      return {
        ...exercise,
        questions: exercise.questions.map((q, i) =>
          i === index ? { ...q, correctAnswer: correction } : q,
        ),
      };
    }
    case "ielts_reading_tfng": {
      if (!exercise.statements[index]) return null;
      if (correction !== "True" && correction !== "False" && correction !== "Not Given") return null;
      const verdict = correction as "True" | "False" | "Not Given";
      return {
        ...exercise,
        statements: exercise.statements.map((s, i) =>
          i === index ? { ...s, correctAnswer: verdict } : s,
        ),
      };
    }
    case "ielts_reading_headings": {
      // The checker sees heading TEXT (see collectKeyCheckItems); map back to id.
      const heading = exercise.headings.find((h) => h.text === correction);
      if (!heading || !exercise.paragraphs[index]) return null;
      return {
        ...exercise,
        paragraphs: exercise.paragraphs.map((p, i) =>
          i === index ? { ...p, correctHeading: heading.id } : p,
        ),
      };
    }
    case "delf_reading_matching":
    case "goethe_reading_matching": {
      // The checker sees text CONTENT (see collectKeyCheckItems); map back to id.
      const text = exercise.texts.find((t) => t.content === correction);
      if (!text || !exercise.prompts[index]) return null;
      return {
        ...exercise,
        prompts: exercise.prompts.map((p, i) =>
          i === index ? { ...p, correctTextId: text.id } : p,
        ),
      };
    }
    case "use_of_english_part4": {
      // The checker names the correct gap phrase; adopt it, then redraw the
      // gap boundary so the exam band still holds. Rejected (-> regeneration)
      // when the corrected phrase loses the key word or can't fit the band.
      const item = exercise.items[index];
      if (!item || !correction.trim()) return null;
      const repaired = repairPart4Boundary(
        { ...item, correctAnswer: correction.trim() },
        item.wordLimit,
      ) as typeof item;
      const words = repaired.correctAnswer.trim().split(/\s+/).filter(Boolean);
      const keyWord = item.keyWord.trim().toLowerCase();
      const hasKey = words.some(
        (word) => word.replace(/[^\p{L}'-]/gu, "").toLowerCase() === keyWord,
      );
      if (!hasKey || words.length < item.wordLimit[0] || words.length > item.wordLimit[1]) {
        return null;
      }
      return {
        ...exercise,
        items: exercise.items.map((it, i) => (i === index ? repaired : it)),
      };
    }
    default:
      return null;
  }
}

// Best-effort AI audit of the generated answer key. A key judged genuinely
// WRONG is re-keyed in place when the checker names the correct option (one
// wrong gap no longer costs a full regeneration cycle); it only throws — which
// the retry loop turns into a fresh generation — when a wrong key can't be
// repaired. "Ambiguous" keys are tolerated (see verifyGeneratedKey). Set
// DISABLE_AI_KEY_CHECK=1 to skip (saves one AI call per key-checked part at
// the cost of letting mis-keyed items through).
async function auditGeneratedKeyOrThrow(exercise: Exercise): Promise<Exercise> {
  if (process.env.DISABLE_AI_KEY_CHECK === "1") return exercise;
  const items = collectKeyCheckItems(exercise);
  if (items.length === 0) return exercise;
  const { valid, corrections } = await verifyGeneratedKey(items, examLanguage(exercise.exam));
  let repaired = exercise;
  const unrepairable: string[] = [];
  for (const item of items) {
    if (valid[item.key]) continue;
    const correction = corrections[item.key];
    const next = correction ? applyKeyCorrection(repaired, item.key, correction) : null;
    if (next) {
      repaired = next;
      console.warn("[generateExercise] re-keyed item from checker correction", {
        type: exercise.type,
        key: item.key,
      });
    } else {
      unrepairable.push(item.key);
    }
  }
  if (unrepairable.length > 0) {
    throw new Error(`Generated answer key failed validation for: ${unrepairable.join(", ")}.`);
  }
  // Re-keying preserves schema validity by construction; re-assert the part
  // invariants (answer ∈ options etc.) all the same — it is pure and cheap.
  if (repaired !== exercise) validatePartShape(repaired);
  return repaired;
}

export async function generateExercise({
  exam,
  part,
  excludeTitles,
  excludeTopics,
  genre,
  focusTags,
  teacherGuidance,
}: GenerateParams): Promise<Exercise> {
  // Sanity guard for callers that pass a malformed writing genre.
  const resolvedGenre = genre && (WRITING_GENRES as readonly string[]).includes(genre) ? genre : undefined;

  let lastError = "Unknown generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, part, {
          excludeTitles,
          excludeTopics,
          genre: isWritingPart(part) ? authoritativeGenre(exam, part as WritingPartId, resolvedGenre) : undefined,
          focusTags,
          teacherGuidance,
        }) + stricterSuffix(attempt);
      const parsed = await chatJson<unknown>({
        model: STRICT_MODEL_PARTS.has(part) ? undefined : generationModelFor(attempt),
        prompt,
        temperature: 0.75,
        topP: 0.9,
        // TOEFL integrated writing carries a passage + lecture; give it the same
        // 90s floor the integrated speaking generator uses.
        signal: generationSignal(exam === "TOEFL" && part === "writing_part1" ? 90000 : 0),
      });
      const exercise = exerciseSchema.parse(
        normalizeGeneratedPayload(parsed, exam, part, resolvedGenre),
      );
      validatePartShape(exercise);
      return await auditGeneratedKeyOrThrow(exercise);
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      // A silently swallowed attempt made retry-driven latency invisible in the
      // logs — always leave a trace of WHY an attempt was discarded.
      console.error("[generateExercise] attempt failed", {
        exam,
        part,
        attempt,
        message: lastError,
      });
      // A timeout only justifies giving up when the NEXT attempt would rerun
      // the SAME model (strict parts, or we already failed over). Attempt 0 on
      // the fast model must still fall back to the strict default on a stall.
      if (isTimeoutAbort(error) && (STRICT_MODEL_PARTS.has(part) || attempt > 0)) break;
    }
  }

  const fallback = buildFallbackExercise(exam, part, excludeTitles);
  if (fallback) {
    return exerciseSchema.parse(fallback);
  }

  throw new Error(`Failed to generate exercise after retries: ${lastError}`);
}
