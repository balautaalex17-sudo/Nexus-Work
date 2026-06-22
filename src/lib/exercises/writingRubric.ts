import type { Exam } from "@/lib/exercises/types";
import { examScale } from "@/lib/exams/registry";

// Per-exam writing rubric. The grader (aiWritingFeedback) reads this to drive
// the examiner identity, the criteria it marks, the band scale (Cambridge 0-5
// vs IELTS 0-9), and how the overall score is computed. Generalising the grader
// onto this spec is what lets IELTS use its own four criteria on the 9-band
// scale without per-exam branching in the grader or the UI.

export interface RubricCriterion {
  // JSONB key stored in feedback.bands / feedback.notes, and the i18n key for
  // the display label (practice.writingFeedback.criteria.<id>).
  id: string;
  // Examiner-prompt label (English exam terminology; the UI localises by id).
  label: string;
  // Examiner-prompt description of what the criterion marks.
  description: string;
  // Stable item key for the mistake hub (dismissed_mistakes / mistake_log).
  // Must never change for existing exams — old dismissals are keyed on it.
  mistakeKey: string;
}

export interface WritingRubricSpec {
  // Examiner identity injected into the grader prompt.
  examinerLabel: string;
  // Per-criterion band ceiling: 5 for Cambridge, 9 for IELTS.
  scaleMax: number;
  // Overall computation: Cambridge sums the four bands (0-20); IELTS averages
  // them to the nearest half band (0-9).
  overall: "sum" | "average_half";
  criteria: RubricCriterion[];
}

const CAMBRIDGE_RUBRIC: WritingRubricSpec = {
  examinerLabel: "Cambridge English examiner",
  scaleMax: 5,
  overall: "sum",
  criteria: [
    {
      id: "content",
      label: "Content",
      description: "Did the response answer the task and cover the required points?",
      mistakeKey: "writing_content",
    },
    {
      id: "communicativeAchievement",
      label: "Communicative Achievement",
      description:
        "Appropriate register, genre conventions, and impact on the target reader.",
      mistakeKey: "writing_communicative_achievement",
    },
    {
      id: "organisation",
      label: "Organisation",
      description: "Cohesion, paragraphing, signposting, and logical flow.",
      mistakeKey: "writing_organisation",
    },
    {
      id: "language",
      label: "Language",
      description: "Range and accuracy of vocabulary and grammar at the target level.",
      mistakeKey: "writing_language",
    },
  ],
};

const IELTS_RUBRIC: WritingRubricSpec = {
  examinerLabel: "IELTS examiner",
  scaleMax: 9,
  overall: "average_half",
  criteria: [
    {
      id: "taskResponse",
      label: "Task Achievement / Response",
      description:
        "How fully the response addresses all parts of the task with a clear, developed position. Task 1: an accurate overview plus the key features and supporting data. Task 2: a clear position sustained throughout with relevant, extended ideas.",
      mistakeKey: "writing_task_response",
    },
    {
      id: "coherenceCohesion",
      label: "Coherence and Cohesion",
      description:
        "Logical organisation and progression of ideas, effective paragraphing, and accurate cohesive devices (linkers, referencing, substitution).",
      mistakeKey: "writing_coherence_cohesion",
    },
    {
      id: "lexicalResource",
      label: "Lexical Resource",
      description:
        "Range, precision, and accuracy of vocabulary, including collocation, word choice, word formation, and spelling.",
      mistakeKey: "writing_lexical_resource",
    },
    {
      id: "grammaticalRange",
      label: "Grammatical Range and Accuracy",
      description:
        "Range of sentence structures and grammatical accuracy, including error density and the effect of errors on the reader.",
      mistakeKey: "writing_grammatical_range",
    },
  ],
};

export function writingRubricSpec(exam: Exam): WritingRubricSpec {
  return examScale(exam) === "ielts_9band" ? IELTS_RUBRIC : CAMBRIDGE_RUBRIC;
}

/** Overall score from the criterion bands, per the spec's rule. */
export function writingOverallScore(spec: WritingRubricSpec, bands: Record<string, number>): number {
  const values = spec.criteria.map((c) => bands[c.id] ?? 0);
  const sum = values.reduce((a, b) => a + b, 0);
  if (spec.overall === "sum") return sum;
  const avg = values.length ? sum / values.length : 0;
  return Math.round(avg * 2) / 2; // nearest half band
}

/** The maximum the overall score can reach (20 for Cambridge, 9 for IELTS). */
export function writingMaxScore(spec: WritingRubricSpec): number {
  return spec.overall === "sum" ? spec.scaleMax * spec.criteria.length : spec.scaleMax;
}

/** Coerce a raw model band to a whole number within [0, scaleMax]. */
export function clampBand(spec: WritingRubricSpec, raw: unknown): number {
  const n = typeof raw === "string" ? Number(raw.trim()) : raw;
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(spec.scaleMax, Math.round(n)));
}
