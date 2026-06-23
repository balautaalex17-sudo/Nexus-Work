import { z } from "zod";
import { chatJson } from "@/lib/gemini/client";
import type { ChartSpec, WritingExercise } from "@/lib/exercises/types";
import {
  WRITING_GENRE_HINTS,
  WRITING_GENRE_LABEL,
  writingExamSpec,
  writingWordTarget,
} from "@/lib/exercises/writing";
import {
  clampBand,
  writingRubricSpec,
  type WritingRubricSpec,
} from "@/lib/exercises/writingRubric";
import { languageProfile } from "@/lib/exams/registry";

// ── Backward compatibility ────────────────────────────────────────────────
// Pre-IELTS feedback rows stored the four Cambridge bands as top-level keys
// (content, communicativeAchievement, organisation, language). The grader is
// now rubric-driven and stores all bands in a generic `bands` map. Lift legacy
// rows into that shape on read so old attempts still parse and render.
const LEGACY_BAND_KEYS = ["content", "communicativeAchievement", "organisation", "language"];

function liftLegacyFeedback(value: unknown): unknown {
  if (!value || typeof value !== "object") return value;
  const v = value as Record<string, unknown>;
  if (v.bands && typeof v.bands === "object") return v; // already the new shape
  const bands: Record<string, number> = {};
  for (const key of LEGACY_BAND_KEYS) {
    if (typeof v[key] === "number") bands[key] = v[key] as number;
  }
  return Object.keys(bands).length > 0 ? { ...v, bands } : v;
}

const rewriteShape = z.object({
  original: z.string(),
  improved: z.string(),
  why: z.string(),
});

const writingFeedbackObject = z.object({
  // Criterion id -> band. Range/criteria are rubric-driven, so the schema is
  // lenient (numbers); the grader clamps to the spec's whole-number scale.
  bands: z.record(z.string(), z.number()).default({}),
  // One-line headline verdict shown first.
  summary: z.string().default(""),
  overall: z.string(),
  // 2-3 concrete next-practice actions, rendered as a checklist.
  priorities: z.array(z.string()).default([]),
  // Criterion id -> detailed notes.
  notes: z.record(z.string(), z.array(z.string())).default({}),
  // 2-3 weak sentences from the response rewritten stronger, with the reason.
  rewrites: z.array(rewriteShape).default([]),
  // A model opening + closing paragraph the learner can study.
  modelParagraphs: z
    .object({ opening: z.string().default(""), closing: z.string().default("") })
    .default({ opening: "", closing: "" }),
  accepted: z.boolean().default(true),
});

export const writingFeedbackSchema = z.preprocess(liftLegacyFeedback, writingFeedbackObject);

export type WritingFeedback = z.infer<typeof writingFeedbackSchema>;

const FEEDBACK_TIMEOUT_MS = Number(process.env.AI_WRITING_TIMEOUT_MS ?? "65000");

function feedbackSignal() {
  const ms = Number.isFinite(FEEDBACK_TIMEOUT_MS) ? FEEDBACK_TIMEOUT_MS : 65000;
  return AbortSignal.timeout(ms);
}

function placeholderFeedback(message: string): WritingFeedback {
  return {
    bands: {},
    summary: "",
    overall: message,
    priorities: [],
    notes: {},
    rewrites: [],
    modelParagraphs: { opening: "", closing: "" },
    accepted: false,
  };
}

// A compact textual rendering of the chart's true data, so the examiner can
// mark whether the candidate's Task 1 description is factually accurate.
function describeChart(chart: ChartSpec): string {
  const head = `${chart.title} (${chart.chartType}${chart.unit ? `, ${chart.unit}` : ""}). Categories: ${chart.categories.join(", ")}.`;
  const series = chart.series
    .map(
      (s) =>
        `${s.name}: ${chart.categories.map((c, i) => `${c}=${s.values[i] ?? "?"}`).join(", ")}`,
    )
    .join(" | ");
  return `${head} ${series}`;
}

function buildFeedbackPrompt(input: {
  exercise: WritingExercise;
  spec: WritingRubricSpec;
  essayText: string;
}) {
  const { exercise, spec, essayText } = input;
  const part = exercise.type;
  const wordCount = essayText.trim() ? essayText.trim().split(/\s+/).length : 0;
  const examSpec = writingExamSpec(exercise.exam, part);
  const genreLabel = WRITING_GENRE_LABEL[exercise.genre];
  const genreHint = WRITING_GENRE_HINTS[exercise.genre];

  const sources =
    exercise.sourceTexts && exercise.sourceTexts.length > 0
      ? `\nSource texts (the candidate had to summarise these):\n${exercise.sourceTexts
          .map((text) => `- ${text.id}: ${text.content}`)
          .join("\n")}`
      : "";
  const structuredBrief = [
    exercise.taskTitle ? `Task title: ${exercise.taskTitle}` : "",
    exercise.taskContext ? `Context: ${exercise.taskContext}` : "",
    exercise.taskPoints && exercise.taskPoints.length > 0
      ? `Required points:\n${exercise.taskPoints.map((point) => `- ${point}`).join("\n")}`
      : "",
    exercise.picturePrompts && exercise.picturePrompts.length > 0
      ? `Picture prompts:\n${exercise.picturePrompts
          .map((point, index) => `- Picture ${index + 1}: ${point}`)
          .join("\n")}`
      : "",
    exercise.finalInstruction ? `Final instruction: ${exercise.finalInstruction}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const chartData =
    exercise.type === "writing_part1" && exercise.chartSpec
      ? `\n\nThe candidate is describing a chart. Mark Task Achievement on whether the description ACCURATELY reports these figures and the key features (overview, highest/lowest, trends, comparisons); penalise invented or misstated numbers.\nTRUE DATA — ${describeChart(exercise.chartSpec)}`
      : "";

  // TOEFL integrated task: feed the grader BOTH sources + the ground-truth
  // relation pairing so Development is marked on whether the candidate accurately
  // reported how the lecture responds to the reading (not on a guess).
  const integratedData =
    exercise.type === "writing_part1" && exercise.integratedSource
      ? (() => {
          const src = exercise.integratedSource;
          const lecture = src.lectureLines.map((l) => l.text).join(" ");
          const relations = src.relations
            .map(
              (r, i) =>
                `  ${i + 1}. Reading point: ${r.readingPoint} → Lecture ${r.relationship}: ${r.lectureResponse}`,
            )
            .join("\n");
          return `\n\nThis is a TOEFL INTEGRATED task. The candidate had to summarise how the lecture responds to the reading. Mark Development on whether the response ACCURATELY and COMPLETELY reports each lecture point AND its relationship to the matching reading point; penalise missing points, points copied from the reading without the lecture's response, and inaccurate paraphrases. The candidate must NOT inject their own opinion.\nREADING PASSAGE:\n"""\n${src.passage}\n"""\nLECTURE TRANSCRIPT:\n"""\n${lecture}\n"""\nGROUND-TRUTH RELATIONS (what an accurate response must convey):\n${relations}`;
        })()
      : "";

  const criteriaList = spec.criteria
    .map((c) => `- ${c.label} (key "${c.id}"): ${c.description}`)
    .join("\n");
  const bandsShape = spec.criteria.map((c) => `"${c.id}": <0-${spec.scaleMax}>`).join(", ");
  const notesShape = spec.criteria.map((c) => `"${c.id}": ["...", "..."]`).join(",\n    ");

  // For a non-English exam (DELE → Spanish, DELF → French) the rubric spec is still
  // the CEFR one (criteria are CEFR-shaped), but the examiner identity and the
  // target-language content (the quoted response, rewrites, and model paragraphs)
  // must be in that language. The feedback prose stays English (as for every exam).
  // Empty for English exams ⇒ identical prompt.
  const profile = languageProfile(exercise.exam);
  const examinerLabel = profile.examinerLabel ?? spec.examinerLabel;
  const languageNote = profile.writingGradeNote ?? "";

  return `You are a senior ${examinerLabel} marking a ${exercise.exam} ${examSpec.examHeading} answer.${languageNote}

Genre: ${genreLabel}.
Genre conventions to enforce: ${genreHint}

Task brief shown to the candidate:
"""
${exercise.prompt}
${structuredBrief ? `\n\n${structuredBrief}` : ""}
"""${sources}${chartData}${integratedData}

Official word requirement: ${writingWordTarget(exercise.exam, part)}.
Internal word-count bounds: ${exercise.wordRange[0]}-${exercise.wordRange[1]} words.
The candidate wrote ${wordCount} words.

Candidate response:
"""
${essayText}
"""

Mark on the rubric below, awarding a WHOLE-NUMBER band from 0 to ${spec.scaleMax} for EACH criterion:
${criteriaList}

Then write:
- Important detail requirement: make the feedback significantly more specific than a normal summary — every claim tied to the actual response.
- For each criterion's notes, write 4-6 detailed notes unless the response is extremely short; for extremely short responses write at least 3 notes per criterion explaining what is missing.
- Each note must be 45-90 words and include all three parts in one paragraph: evidence from the response, why it matters for that criterion, and a concrete fix or rewrite the learner can use next time.
- Do not write generic notes like "use more vocabulary" or "organise better". Every note needs a quote, a paragraph/sentence reference, or a missing-task-point reference.
- "summary": ONE short sentence (max 20 words) — the headline verdict of how well the task was achieved overall. The learner reads this first, so make it plain and direct. Do NOT invent an overall band/score here (the app computes the overall from the criterion bands).
- "overall": 2 to 4 SHORT sentences (about 60-100 words total) in plain English. Name the single strongest aspect and the single most consequential weakness. Keep sentences short and scannable. Do NOT list next steps here — those go in "priorities".
- "priorities": 2-3 concrete next-practice actions, each a short self-contained phrase or single sentence (NOT a paragraph), e.g. "Cut 15-20 words by trimming redundant phrases to meet the word limit." These render as a numbered checklist, so each must stand alone and be directly actionable.
- "notes": detailed, criterion-specific feedback keyed by the criterion keys above. For each note:
    * QUOTE the candidate's wording in inline double-quotes (e.g. "...the situation was very bad...") or describe a concrete moment by paragraph/sentence position;
    * EXPLAIN what's strong or weak about it in terms of THAT criterion;
    * SUGGEST a concrete rewrite, alternative phrase, or technique to apply — not a vague "be clearer" or "vary vocabulary".
  No generic praise; every bullet must be tied to the actual response. Avoid lists of single words — write full sentences with the quote embedded.
- "rewrites": pick the 2-3 WEAKEST sentences the candidate actually wrote. For each, give "original" (their exact sentence, quoted verbatim), "improved" (a stronger version at the target level that keeps their meaning), and "why" (one sentence naming what the rewrite fixes — grammar, register, cohesion, or precision). If the response is too short to have weak sentences, return an empty array.
- "modelParagraphs": write a short model "opening" and "closing" paragraph for THIS task at the target band, in the correct genre and register, as exemplars the learner can study (do not reuse the candidate's wording).

Reply with strict JSON only:
{
  "bands": { ${bandsShape} },
  "summary": "...",
  "overall": "...",
  "priorities": ["...", "..."],
  "notes": {
    ${notesShape}
  },
  "rewrites": [{ "original": "...", "improved": "...", "why": "..." }],
  "modelParagraphs": { "opening": "...", "closing": "..." }
}`;
}

export async function gradeWriting(input: {
  exercise: WritingExercise;
  essayText: string;
}): Promise<WritingFeedback> {
  const essayText = input.essayText.trim();
  if (!essayText) {
    return placeholderFeedback("Empty response. Write at least the minimum word count and submit again.");
  }

  const spec = writingRubricSpec(input.exercise.exam);

  try {
    const prompt = buildFeedbackPrompt({ exercise: input.exercise, spec, essayText });

    const raw = await chatJson<unknown>({
      prompt,
      temperature: 0.2,
      maxTokens: 7000,
      signal: feedbackSignal(),
    });

    const parsed = writingFeedbackSchema.safeParse(raw);
    if (!parsed.success) {
      console.error("[gradeWriting] schema parse failed", {
        issues: parsed.error.issues.slice(0, 8),
        snippet: JSON.stringify(raw).slice(0, 600),
      });
      return placeholderFeedback("Marker returned an unreadable verdict. Re-submit to try again.");
    }

    // Keep only the rubric's criteria, clamped to the scale's whole-number band.
    const bands: Record<string, number> = {};
    for (const criterion of spec.criteria) {
      bands[criterion.id] = clampBand(spec, parsed.data.bands[criterion.id]);
    }
    return { ...parsed.data, bands };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Marker unavailable.";
    console.error("[gradeWriting] grading failed", { message });
    return placeholderFeedback(`AI marker temporarily unavailable: ${message}`);
  }
}
