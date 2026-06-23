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
  // Per-criterion band ceiling: 5 for Cambridge/TOEFL, 9 for IELTS.
  scaleMax: number;
  // Overall computation: Cambridge sums the four bands (0-20); IELTS averages
  // them to the nearest half band (0-9); TOEFL averages to the nearest whole
  // point (0-5, scaled to a 0-30 section in diagnostics).
  overall: "sum" | "average_half" | "average";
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

// TOEFL iBT Writing — ETS rates each task holistically 0-5 across three analytic
// strands (Development, Organization, Language Use), then scales to the 0-30
// section. Model it as three 0-5 criteria averaged to a whole point; diagnostics
// maps the stored 0-5 to a /30 section estimate (KTD1).
const TOEFL_RUBRIC: WritingRubricSpec = {
  examinerLabel: "TOEFL iBT (ETS) writing rater",
  scaleMax: 5,
  overall: "average",
  criteria: [
    {
      id: "development",
      label: "Development",
      description:
        "How well the response addresses the task and develops its ideas with relevant, well-chosen detail. For the integrated task: accurate, complete coverage of how the lecture relates to the reading. For the discussion task: a clearly stated, well-supported contribution.",
      mistakeKey: "writing_development",
    },
    {
      id: "organization",
      label: "Organization",
      description:
        "Unity, progression, and coherence — logical connections between ideas, effective use of cohesive devices, and a clear overall structure.",
      mistakeKey: "writing_organization",
    },
    {
      id: "languageUse",
      label: "Language Use",
      description:
        "Range and control of grammar and vocabulary, including syntactic variety, idiomaticity, word choice, and the effect of any errors on clarity.",
      mistakeKey: "writing_language_use",
    },
  ],
};

export function writingRubricSpec(exam: Exam): WritingRubricSpec {
  const scale = examScale(exam);
  if (scale === "ielts_9band") return IELTS_RUBRIC;
  if (scale === "toefl_30") return TOEFL_RUBRIC;
  return CAMBRIDGE_RUBRIC;
}

/** Overall score from the criterion bands, per the spec's rule. */
export function writingOverallScore(spec: WritingRubricSpec, bands: Record<string, number>): number {
  const values = spec.criteria.map((c) => bands[c.id] ?? 0);
  const sum = values.reduce((a, b) => a + b, 0);
  if (spec.overall === "sum") return sum;
  const avg = values.length ? sum / values.length : 0;
  if (spec.overall === "average") return Math.round(avg); // nearest whole point (TOEFL 0-5)
  return Math.round(avg * 2) / 2; // nearest half band (IELTS)
}

/** The maximum the overall score can reach (20 Cambridge, 9 IELTS, 5 TOEFL). */
export function writingMaxScore(spec: WritingRubricSpec): number {
  return spec.overall === "sum" ? spec.scaleMax * spec.criteria.length : spec.scaleMax;
}

/** Coerce a raw model band to a whole number within [0, scaleMax]. */
export function clampBand(spec: WritingRubricSpec, raw: unknown): number {
  const n = typeof raw === "string" ? Number(raw.trim()) : raw;
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(spec.scaleMax, Math.round(n)));
}
