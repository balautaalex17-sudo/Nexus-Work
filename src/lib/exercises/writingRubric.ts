import type { Exam } from "@/lib/exercises/types";

// Per-EXAM (per-level) writing rubric. The grader (aiWritingFeedback) reads this
// to drive the examiner identity, the criteria it marks, the band scale, and how
// the overall score is computed. Each exam is graded on ITS OWN official criteria:
// Cambridge subscales differ by level (A2 Key drops Communicative Achievement),
// IELTS/TOEFL keep their own four/three, and DELE/DELF/Goethe use the real
// Instituto Cervantes / France Éducation international / Goethe-Institut criteria
// (in the exam's own language) rather than the Cambridge set.
//
// Source of truth for the criteria + scales: docs/research/exam-grading-criteria.md.
//
// Simplifications (single AI grader, not the official multi-examiner scheme) are
// documented in that file: DELE = analytic categories only (0-3, no holistic
// blend); DELF = integer 0-5 per criterion (not the discrete tier points, uniform
// across levels); Goethe = 0-4 per criterion (A=4 … E=0). TOEFL stays legacy.

export interface RubricCriterion {
  // JSONB key stored in feedback.bands / feedback.notes. Stable — never change an
  // existing exam's id (old dismissed_mistakes + stored rows are keyed on it).
  id: string;
  // Display + examiner-prompt label. English exam terminology for Cambridge/IELTS/
  // TOEFL; the official Spanish/French/German term for DELE/DELF/Goethe. The review
  // UI renders this directly (falling back from any matching i18n key), so a
  // non-English exam keeps its authentic criterion name.
  label: string;
  // Examiner-prompt description of what the criterion marks (always English — the
  // grader reads it; the candidate response is in the exam's language).
  description: string;
  // Stable item key for the mistake hub (dismissed_mistakes / mistake_log).
  mistakeKey: string;
}

export interface WritingRubricSpec {
  // Examiner identity injected into the grader prompt (languageProfile overrides it
  // for non-English exams).
  examinerLabel: string;
  // Per-criterion band ceiling (uniform within a spec): Cambridge/TOEFL/DELF 5,
  // IELTS 9, DELE 3, Goethe 4.
  scaleMax: number;
  // Overall computation: `sum` (Cambridge/DELE/DELF/Goethe), `average_half` (IELTS,
  // nearest 0.5), `average` (TOEFL, nearest whole point).
  overall: "sum" | "average_half" | "average";
  criteria: RubricCriterion[];
}

function c(id: string, label: string, description: string, mistakeKey: string): RubricCriterion {
  return { id, label, description, mistakeKey };
}

// ── Cambridge English ────────────────────────────────────────────────────────
// One CEFR-linked scale; each subscale 0-5, summed. A2 Key drops Communicative
// Achievement; B1–C2 use all four. (Ids/mistakeKeys preserved from the previous
// shared rubric so stored rows + dismissals still match.)
const CAMBRIDGE_CONTENT = c(
  "content",
  "Content",
  "Did the response answer the task and cover the required points? (Target reader fully informed.)",
  "writing_content",
);
const CAMBRIDGE_CA = c(
  "communicativeAchievement",
  "Communicative Achievement",
  "Appropriate register, genre conventions, and impact on the target reader.",
  "writing_communicative_achievement",
);
const CAMBRIDGE_ORG = c(
  "organisation",
  "Organisation",
  "Cohesion, paragraphing, linking words, and logical flow.",
  "writing_organisation",
);
const CAMBRIDGE_LANG = c(
  "language",
  "Language",
  "Range and accuracy of vocabulary and grammar at the target level.",
  "writing_language",
);

function cambridgeWriting(level: "A2" | "B1" | "B2" | "C1" | "C2"): WritingRubricSpec {
  const criteria =
    level === "A2"
      ? [CAMBRIDGE_CONTENT, CAMBRIDGE_ORG, CAMBRIDGE_LANG] // A2 Key: no Communicative Achievement
      : [CAMBRIDGE_CONTENT, CAMBRIDGE_CA, CAMBRIDGE_ORG, CAMBRIDGE_LANG];
  return { examinerLabel: "Cambridge English examiner", scaleMax: 5, overall: "sum", criteria };
}

// ── IELTS (Academic + General Training) ──────────────────────────────────────
const IELTS_WRITING: WritingRubricSpec = {
  examinerLabel: "IELTS examiner",
  scaleMax: 9,
  overall: "average_half",
  criteria: [
    c(
      "taskResponse",
      "Task Achievement / Response",
      "How fully the response addresses all parts of the task with a clear, developed position. Task 1: accurate overview + key features and data. Task 2: a clear position sustained throughout with relevant, extended ideas.",
      "writing_task_response",
    ),
    c(
      "coherenceCohesion",
      "Coherence and Cohesion",
      "Logical organisation and progression of ideas, effective paragraphing, and accurate cohesive devices (linkers, referencing, substitution).",
      "writing_coherence_cohesion",
    ),
    c(
      "lexicalResource",
      "Lexical Resource",
      "Range, precision, and accuracy of vocabulary, including collocation, word choice, word formation, and spelling.",
      "writing_lexical_resource",
    ),
    c(
      "grammaticalRange",
      "Grammatical Range and Accuracy",
      "Range of sentence structures and grammatical accuracy, including error density and the effect of errors on the reader.",
      "writing_grammatical_range",
    ),
  ],
};

// ── TOEFL iBT (legacy format the app's task types model) ─────────────────────
const TOEFL_WRITING: WritingRubricSpec = {
  examinerLabel: "TOEFL iBT (ETS) writing rater",
  scaleMax: 5,
  overall: "average",
  criteria: [
    c(
      "development",
      "Development",
      "How well the response addresses the task and develops ideas with relevant detail. Integrated task: accurate, complete coverage of how the lecture relates to the reading. Discussion task: a clearly stated, well-supported contribution.",
      "writing_development",
    ),
    c(
      "organization",
      "Organization",
      "Unity, progression, and coherence — logical connections between ideas, effective cohesive devices, and a clear overall structure.",
      "writing_organization",
    ),
    c(
      "languageUse",
      "Language Use",
      "Range and control of grammar and vocabulary, including syntactic variety, idiomaticity, word choice, and the effect of any errors on clarity.",
      "writing_language_use",
    ),
  ],
};

// ── DELE (Instituto Cervantes) — analytic categories, 0-3, summed ────────────
// Labels stay Spanish (official terms). Categories change by level (2024 renewal
// for C1/C2). See docs/research/exam-grading-criteria.md.
const DELE_ADECUACION = c(
  "deleAdecuacion",
  "Adecuación al género discursivo y a la tarea",
  "Appropriateness to the discourse genre and the task: does the text do what the task asks, in the expected text type and register?",
  "writing_dele_adecuacion",
);
const DELE_COHERENCIA = c(
  "deleCoherencia",
  "Coherencia",
  "Coherence and cohesion: organisation, paragraphing, connectors, and logical progression.",
  "writing_dele_coherencia",
);
const DELE_CORRECCION = c(
  "deleCorreccion",
  "Corrección",
  "Grammatical and orthographic accuracy for the level.",
  "writing_dele_correccion",
);
const DELE_ALCANCE = c(
  "deleAlcance",
  "Alcance",
  "Range of lexical and grammatical resources deployed for the level.",
  "writing_dele_alcance",
);
const DELE_CUMPLIMIENTO = c(
  "deleCumplimiento",
  "Cumplimiento de la tarea",
  "Task completion, including mediation where required by the task (2024 C1/C2 criterion).",
  "writing_dele_cumplimiento",
);
const DELE_USO_LENGUA = c(
  "deleUsoLengua",
  "Uso de la lengua",
  "Control and appropriateness of language (grammar, vocabulary, spelling) for the level.",
  "writing_dele_uso_lengua",
);

function deleWriting(level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2"): WritingRubricSpec {
  const base = { examinerLabel: "examinador/a del DELE (Instituto Cervantes)", scaleMax: 3, overall: "sum" as const };
  switch (level) {
    case "A1":
      // A1 writing is marked holistically only — one overall band.
      return {
        ...base,
        criteria: [
          c(
            "deleCumplimiento",
            "Logro de la tarea",
            "Overall (holistic) achievement of the short A1 writing task: are the required points communicated comprehensibly?",
            "writing_dele_cumplimiento",
          ),
        ],
      };
    case "A2":
      return { ...base, criteria: [DELE_USO_LENGUA, DELE_CUMPLIMIENTO] };
    case "B1":
    case "B2":
      return { ...base, criteria: [DELE_ADECUACION, DELE_COHERENCIA, DELE_CORRECCION, DELE_ALCANCE] };
    case "C1":
    case "C2":
      // 2024 renewal: holistic dropped; "Adecuación" → "Cumplimiento de la tarea".
      return { ...base, criteria: [DELE_COHERENCIA, DELE_ALCANCE, DELE_CORRECCION, DELE_CUMPLIMIENTO] };
  }
}

// ── DELF / DALF (France Éducation international) — 5 criteria, 0-5, summed ────
// Post-2022 uniform grille (same 5 criteria every level). Labels stay French.
const DELF_WRITING_CRITERIA: RubricCriterion[] = [
  c(
    "delfRealisation",
    "Réalisation de la tâche",
    "Task fulfilment: respects the instruction, text type, and length; addresses the required content.",
    "writing_delf_realisation",
  ),
  c(
    "delfCoherence",
    "Cohérence et cohésion",
    "Coherence and cohesion: structure (intro/development/conclusion), connectors, and layout suited to the text type.",
    "writing_delf_coherence",
  ),
  c(
    "delfSociolinguistique",
    "Adéquation sociolinguistique",
    "Sociolinguistic appropriateness: register fits the situation, correct tu/vous, appropriate formulas.",
    "writing_delf_sociolinguistique",
  ),
  c(
    "delfLexique",
    "Lexique",
    "Vocabulary range and control for the level, including spelling of common words.",
    "writing_delf_lexique",
  ),
  c(
    "delfMorphosyntaxe",
    "Morphosyntaxe",
    "Morphosyntax: range and accuracy of grammatical structures for the level.",
    "writing_delf_morphosyntaxe",
  ),
];
const DELF_WRITING: WritingRubricSpec = {
  examinerLabel: "examinateur/rice DELF/DALF (France Éducation international)",
  scaleMax: 5,
  overall: "sum",
  criteria: DELF_WRITING_CRITERIA,
};

// ── Goethe-Zertifikat (Goethe-Institut) — A–E bands modelled 0-4, summed ─────
// Labels stay German. Criteria change by level. See research doc.
const GOETHE_ERFUELLUNG = c(
  "goetheErfuellung",
  "Aufgabenerfüllung",
  "Task fulfilment: content, scope, and the required communicative functions and register.",
  "writing_goethe_erfuellung",
);
const GOETHE_KOHAERENZ = c(
  "goetheKohaerenz",
  "Kohärenz",
  "Text structure, logic, and linking (Verknüpfung).",
  "writing_goethe_kohaerenz",
);
const GOETHE_WORTSCHATZ = c(
  "goetheWortschatz",
  "Wortschatz",
  "Vocabulary range and control (Spektrum + Beherrschung).",
  "writing_goethe_wortschatz",
);
const GOETHE_STRUKTUREN = c(
  "goetheStrukturen",
  "Strukturen",
  "Grammatical structures range and control (morphology, syntax, orthography).",
  "writing_goethe_strukturen",
);
const GOETHE_TEXTAUFBAU = c(
  "goetheTextaufbau",
  "Textaufbau",
  "Text construction and argumentation (C2).",
  "writing_goethe_textaufbau",
);

function goetheWriting(level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2"): WritingRubricSpec {
  const base = { examinerLabel: "Prüfer/in des Goethe-Zertifikats (Goethe-Institut)", scaleMax: 4, overall: "sum" as const };
  switch (level) {
    case "A1":
      return {
        ...base,
        criteria: [
          c(
            "goetheErfuellung",
            "Erfüllung der Aufgabenstellung",
            "Task fulfilment across the content points of the short A1 writing task.",
            "writing_goethe_erfuellung",
          ),
          c(
            "goetheKommunikativ",
            "Kommunikative Gestaltung",
            "Communicative shaping: text-type conventions (greeting, closing, register).",
            "writing_goethe_kommunikativ",
          ),
        ],
      };
    case "A2":
      return {
        ...base,
        criteria: [
          GOETHE_ERFUELLUNG,
          c(
            "goetheSprache",
            "Sprache",
            "Language combined: coherence, vocabulary, and structures for the level.",
            "writing_goethe_sprache",
          ),
        ],
      };
    case "B1":
    case "B2":
    case "C1":
      return { ...base, criteria: [GOETHE_ERFUELLUNG, GOETHE_KOHAERENZ, GOETHE_WORTSCHATZ, GOETHE_STRUKTUREN] };
    case "C2":
      return {
        ...base,
        criteria: [GOETHE_ERFUELLUNG, GOETHE_TEXTAUFBAU, GOETHE_KOHAERENZ, GOETHE_WORTSCHATZ, GOETHE_STRUKTUREN],
      };
  }
}

export function writingRubricSpec(exam: Exam): WritingRubricSpec {
  switch (exam) {
    case "KET":
      return cambridgeWriting("A2");
    case "PET":
      return cambridgeWriting("B1");
    case "FCE":
      return cambridgeWriting("B2");
    case "CAE":
      return cambridgeWriting("C1");
    case "CPE":
      return cambridgeWriting("C2");
    case "IELTS_A":
    case "IELTS_GT":
      return IELTS_WRITING;
    case "TOEFL":
      return TOEFL_WRITING;
    case "DELE_A1":
      return deleWriting("A1");
    case "DELE_A2":
      return deleWriting("A2");
    case "DELE_B1":
      return deleWriting("B1");
    case "DELE_B2":
      return deleWriting("B2");
    case "DELE_C1":
      return deleWriting("C1");
    case "DELE_C2":
      return deleWriting("C2");
    case "DELF_A1":
    case "DELF_A2":
    case "DELF_B1":
    case "DELF_B2":
    case "DALF_C1":
    case "DALF_C2":
      return DELF_WRITING;
    case "GOETHE_A1":
      return goetheWriting("A1");
    case "GOETHE_A2":
      return goetheWriting("A2");
    case "GOETHE_B1":
      return goetheWriting("B1");
    case "GOETHE_B2":
      return goetheWriting("B2");
    case "GOETHE_C1":
      return goetheWriting("C1");
    case "GOETHE_C2":
      return goetheWriting("C2");
  }
}

/** Overall score from the criterion bands, per the spec's rule. */
export function writingOverallScore(spec: WritingRubricSpec, bands: Record<string, number>): number {
  const values = spec.criteria.map((crit) => bands[crit.id] ?? 0);
  const sum = values.reduce((a, b) => a + b, 0);
  if (spec.overall === "sum") return sum;
  const avg = values.length ? sum / values.length : 0;
  if (spec.overall === "average") return Math.round(avg); // nearest whole point (TOEFL 0-5)
  return Math.round(avg * 2) / 2; // nearest half band (IELTS)
}

/** The maximum the overall score can reach. */
export function writingMaxScore(spec: WritingRubricSpec): number {
  return spec.overall === "sum" ? spec.scaleMax * spec.criteria.length : spec.scaleMax;
}

/** Coerce a raw model band to a whole number within [0, scaleMax]. */
export function clampBand(spec: WritingRubricSpec, raw: unknown): number {
  const n = typeof raw === "string" ? Number(raw.trim()) : raw;
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(spec.scaleMax, Math.round(n)));
}
