import type { Exam } from "@/lib/exercises/types";
import { examScale } from "@/lib/exams/registry";

// Per-exam speaking rubric — the direct parallel of writingRubric.ts. The grader
// (lib/speaking/grade.ts) reads this to drive the examiner identity, the criteria
// it marks, the band scale (Cambridge 0-5 vs IELTS 0-9), and how the overall is
// computed. Three criteria are graded from the transcript; the fourth
// (Pronunciation, `audio: true`) is graded from the candidate's recorded audio.
// Generalising the grader onto this spec lets IELTS use its own four criteria on
// the 9-band scale with no per-exam branching in the grader or the review page.

export interface SpeakingRubricCriterion {
  // JSONB key stored in feedback.bands / feedback.notes, and the i18n key for the
  // display label (dashboard.speaking.criteria.<id>).
  id: string;
  // Examiner-prompt label (English exam terminology; the UI localises by id).
  label: string;
  // Examiner-prompt description of what the criterion marks.
  description: string;
  // True for the single Pronunciation criterion, graded from audio (not the
  // transcript) and excluded from the total when the audio pass is unavailable.
  audio: boolean;
}

export interface SpeakingRubricSpec {
  examinerLabel: string;
  // Per-criterion band ceiling: 5 Cambridge, 9 IELTS, 4 TOEFL.
  scaleMax: number;
  // Overall: Cambridge sums the bands (0-20/0-15); IELTS averages to nearest 0.5;
  // TOEFL averages to the nearest whole point (0-4, scaled to 0-30 in diagnostics).
  overall: "sum" | "average_half" | "average";
  criteria: SpeakingRubricCriterion[];
}

// Cambridge ids are PRESERVED verbatim — old stored speaking_feedback rows are
// keyed on these (grammarVocabulary / discourseManagement / pronunciation /
// interactiveCommunication), and the back-compat preprocess lifts them by id.
const CAMBRIDGE_SPEAKING: SpeakingRubricSpec = {
  examinerLabel: "Cambridge English Speaking examiner",
  scaleMax: 5,
  overall: "sum",
  criteria: [
    {
      id: "grammarVocabulary",
      label: "Grammar and Vocabulary",
      description: "range and accuracy of grammar and vocabulary for the level.",
      audio: false,
    },
    {
      id: "discourseManagement",
      label: "Discourse Management",
      description: "coherence, extent, and relevance of the candidate's contributions.",
      audio: false,
    },
    {
      id: "interactiveCommunication",
      label: "Interactive Communication",
      description: "initiating, responding, and keeping the interaction going.",
      audio: false,
    },
    {
      id: "pronunciation",
      label: "Pronunciation",
      description: "individual sounds, word and sentence stress, intonation, and intelligibility.",
      audio: true,
    },
  ],
};

const IELTS_SPEAKING: SpeakingRubricSpec = {
  examinerLabel: "IELTS Speaking examiner",
  scaleMax: 9,
  overall: "average_half",
  criteria: [
    {
      id: "fluencyCoherence",
      label: "Fluency and Coherence",
      description:
        "speech rate and continuity, logical sequencing of ideas, and the range and use of cohesive devices and discourse markers.",
      audio: false,
    },
    {
      id: "lexicalResource",
      label: "Lexical Resource",
      description:
        "range, precision, and flexibility of vocabulary, including paraphrase, collocation, and less common items.",
      audio: false,
    },
    {
      id: "grammaticalRange",
      label: "Grammatical Range and Accuracy",
      description:
        "range of sentence structures and grammatical accuracy, including the frequency and effect of errors.",
      audio: false,
    },
    {
      id: "pronunciation",
      label: "Pronunciation",
      description:
        "the range and control of pronunciation features: individual sounds, word and sentence stress, intonation, and overall intelligibility.",
      audio: true,
    },
  ],
};

// TOEFL iBT Speaking — ETS rates each task holistically 0-4 across Delivery,
// Language Use, and Topic Development, then scales to the 0-30 section. The fourth
// criterion (Pronunciation) is the audio-derived one, kept for the heatmap. The
// stored 0-4 holistic maps to a /30 section estimate in diagnostics (KTD1).
const TOEFL_SPEAKING: SpeakingRubricSpec = {
  examinerLabel: "TOEFL iBT (ETS) speaking rater",
  scaleMax: 4,
  overall: "average",
  criteria: [
    {
      id: "delivery",
      label: "Delivery",
      description:
        "clarity, fluency, and pace of speech — smooth, intelligible delivery with well-controlled intonation and few hesitations.",
      audio: false,
    },
    {
      id: "languageUse",
      label: "Language Use",
      description:
        "range and control of grammar and vocabulary — effective, accurate, and varied use of structures and word choice.",
      audio: false,
    },
    {
      id: "topicDevelopment",
      label: "Topic Development",
      description:
        "relevance, completeness, and coherence of ideas — a sustained, well-connected response that fully addresses the prompt.",
      audio: false,
    },
    {
      id: "pronunciation",
      label: "Pronunciation",
      description:
        "individual sounds, word and sentence stress, intonation, and overall intelligibility.",
      audio: true,
    },
  ],
};

export function speakingRubricSpec(exam: Exam): SpeakingRubricSpec {
  const scale = examScale(exam);
  if (scale === "ielts_9band") return IELTS_SPEAKING;
  if (scale === "toefl_30") return TOEFL_SPEAKING;
  return CAMBRIDGE_SPEAKING;
}

/** The three transcript-graded criteria (everything except Pronunciation). */
export function speakingTranscriptCriteria(spec: SpeakingRubricSpec): SpeakingRubricCriterion[] {
  return spec.criteria.filter((c) => !c.audio);
}

/** The single audio-graded (Pronunciation) criterion. */
export function speakingAudioCriterion(spec: SpeakingRubricSpec): SpeakingRubricCriterion {
  return spec.criteria.find((c) => c.audio) ?? spec.criteria[spec.criteria.length - 1];
}

/** Coerce a raw model band to a whole number within [0, scaleMax]. */
export function clampSpeakingBand(spec: SpeakingRubricSpec, raw: unknown): number {
  const n = typeof raw === "string" ? Number(raw.trim()) : raw;
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(spec.scaleMax, Math.round(n)));
}
