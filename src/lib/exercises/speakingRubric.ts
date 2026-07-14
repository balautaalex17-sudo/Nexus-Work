import type { Exam } from "@/lib/exercises/types";

// Per-EXAM (per-level) speaking rubric — the direct parallel of writingRubric.ts.
// The grader (lib/speaking/grade.ts) reads this to drive the examiner identity, the
// criteria it marks, the band scale, and how the overall is computed. Transcript
// criteria are graded from the transcript; a criterion with `audio: true`
// (Pronunciation / Maîtrise phonologique / Aussprache) is graded from the recorded
// audio. Some exams (DELE) have NO pronunciation criterion — `speakingAudioCriterion`
// then returns null and the grade omits a pronunciation band (the heatmap still renders).
//
// Each exam is graded on ITS OWN official criteria; Cambridge subscales differ by
// level (A2 Key drops Discourse Management; C1/C2 split Grammar and Vocabulary into
// Grammatical Resource + Lexical Resource). Source: docs/research/exam-grading-criteria.md.

export interface SpeakingRubricCriterion {
  // JSONB key stored in feedback.bands / feedback.notes. Stable — never change an
  // existing exam's id (old stored speaking_feedback rows are keyed on it).
  id: string;
  // Display + examiner-prompt label. English exam terminology for Cambridge/IELTS/
  // TOEFL; the official Spanish/French/German term for DELE/DELF/Goethe. The review
  // UI renders this directly (falling back from any matching i18n key).
  label: string;
  // Examiner-prompt description of what the criterion marks (always English).
  description: string;
  // True for the audio-graded criterion (Pronunciation etc.), excluded from the
  // total when the audio pass is unavailable.
  audio: boolean;
}

export interface SpeakingRubricSpec {
  examinerLabel: string;
  // Per-criterion band ceiling (uniform within a spec): Cambridge/DELF 5, IELTS 9,
  // TOEFL 4, DELE 3, Goethe 4.
  scaleMax: number;
  // Overall: `sum` (Cambridge/DELE/DELF/Goethe), `average_half` (IELTS), `average`
  // (TOEFL, nearest whole point).
  overall: "sum" | "average_half" | "average";
  criteria: SpeakingRubricCriterion[];
}

function c(id: string, label: string, description: string, audio = false): SpeakingRubricCriterion {
  return { id, label, description, audio };
}

// ── Cambridge English ────────────────────────────────────────────────────────
// Ids/labels preserved from the previous shared rubric so stored rows still match.
const CAM_GRAMMAR_VOCAB = c(
  "grammarVocabulary",
  "Grammar and Vocabulary",
  "range and accuracy of grammar and vocabulary for the level.",
);
const CAM_GRAMMATICAL_RESOURCE = c(
  "grammaticalResource",
  "Grammatical Resource",
  "control of a range of simple and complex grammatical forms (C1/C2, split from Grammar & Vocabulary).",
);
const CAM_LEXICAL_RESOURCE = c(
  "lexicalResource",
  "Lexical Resource",
  "range and precision of vocabulary to give and exchange views (C1/C2, split from Grammar & Vocabulary).",
);
const CAM_DISCOURSE = c(
  "discourseManagement",
  "Discourse Management",
  "coherence, extent, and relevance of the candidate's contributions.",
);
const CAM_INTERACTIVE = c(
  "interactiveCommunication",
  "Interactive Communication",
  "initiating, responding, and keeping the interaction going.",
);
const CAM_PRONUNCIATION = c(
  "pronunciation",
  "Pronunciation",
  "individual sounds, word and sentence stress, intonation, and intelligibility.",
  true,
);

function cambridgeSpeaking(level: "A2" | "B1" | "B2" | "C1" | "C2"): SpeakingRubricSpec {
  const base = { examinerLabel: "Cambridge English Speaking examiner", scaleMax: 5, overall: "sum" as const };
  if (level === "A2") {
    // A2 Key: no Discourse Management.
    return { ...base, criteria: [CAM_GRAMMAR_VOCAB, CAM_INTERACTIVE, CAM_PRONUNCIATION] };
  }
  if (level === "B1" || level === "B2") {
    return { ...base, criteria: [CAM_GRAMMAR_VOCAB, CAM_DISCOURSE, CAM_INTERACTIVE, CAM_PRONUNCIATION] };
  }
  // C1/C2: Grammar & Vocabulary split into Grammatical Resource + Lexical Resource.
  return {
    ...base,
    criteria: [
      CAM_GRAMMATICAL_RESOURCE,
      CAM_LEXICAL_RESOURCE,
      CAM_DISCOURSE,
      CAM_INTERACTIVE,
      CAM_PRONUNCIATION,
    ],
  };
}

// ── IELTS ────────────────────────────────────────────────────────────────────
const IELTS_SPEAKING: SpeakingRubricSpec = {
  examinerLabel: "IELTS Speaking examiner",
  scaleMax: 9,
  overall: "average_half",
  criteria: [
    c(
      "fluencyCoherence",
      "Fluency and Coherence",
      "speech rate and continuity, logical sequencing of ideas, and the range and use of cohesive devices and discourse markers.",
    ),
    c(
      "lexicalResource",
      "Lexical Resource",
      "range, precision, and flexibility of vocabulary, including paraphrase, collocation, and less common items.",
    ),
    c(
      "grammaticalRange",
      "Grammatical Range and Accuracy",
      "range of sentence structures and grammatical accuracy, including the frequency and effect of errors.",
    ),
    c(
      "pronunciation",
      "Pronunciation",
      "the range and control of pronunciation features: individual sounds, word and sentence stress, intonation, and overall intelligibility.",
      true,
    ),
  ],
};

// ── TOEFL iBT (legacy) ───────────────────────────────────────────────────────
const TOEFL_SPEAKING: SpeakingRubricSpec = {
  examinerLabel: "TOEFL iBT (ETS) speaking rater",
  scaleMax: 4,
  overall: "average",
  criteria: [
    c(
      "delivery",
      "Delivery",
      "clarity, fluency, and pace of speech — smooth, intelligible delivery with well-controlled intonation and few hesitations.",
    ),
    c(
      "languageUse",
      "Language Use",
      "range and control of grammar and vocabulary — effective, accurate, and varied structures and word choice.",
    ),
    c(
      "topicDevelopment",
      "Topic Development",
      "relevance, completeness, and coherence of ideas — a sustained, well-connected response that fully addresses the prompt.",
    ),
    c(
      "pronunciation",
      "Pronunciation",
      "individual sounds, word and sentence stress, intonation, and overall intelligibility.",
      true,
    ),
  ],
};

// ── DELE (Instituto Cervantes) — analytic categories, 0-3, no pronunciation cat ──
const DELE_USO_LENGUA = c("deleUsoLengua", "Uso de la lengua", "control and appropriateness of grammar and vocabulary for the level.");
const DELE_CUMPLIMIENTO = c("deleCumplimiento", "Cumplimiento de la tarea", "task completion (and mediation where required, 2024 C1/C2).");
const DELE_COHERENCIA = c("deleCoherencia", "Coherencia", "coherence and organisation of the spoken contributions.");
const DELE_FLUIDEZ = c("deleFluidez", "Fluidez", "fluency: speech rate, continuity, and pausing.");
const DELE_CORRECCION = c("deleCorreccion", "Corrección", "grammatical and lexical accuracy (pronunciation folds in here).");
const DELE_ALCANCE = c("deleAlcance", "Alcance", "range of lexical and grammatical resources for the level.");

function deleSpeaking(level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2"): SpeakingRubricSpec {
  const base = { examinerLabel: "examinador/a del DELE (Instituto Cervantes)", scaleMax: 3, overall: "sum" as const };
  if (level === "A1" || level === "A2") {
    return { ...base, criteria: [DELE_USO_LENGUA, DELE_CUMPLIMIENTO] };
  }
  if (level === "B1" || level === "B2") {
    return { ...base, criteria: [DELE_COHERENCIA, DELE_FLUIDEZ, DELE_CORRECCION, DELE_ALCANCE] };
  }
  // 2024 C1/C2 renewal.
  return { ...base, criteria: [DELE_FLUIDEZ, DELE_CORRECCION, DELE_ALCANCE, DELE_CUMPLIMIENTO] };
}

// ── DELF / DALF — 4 criteria incl. Maîtrise phonologique (audio), 0-5, summed ──
const DELF_SPEAKING: SpeakingRubricSpec = {
  examinerLabel: "examinateur/rice DELF/DALF (France Éducation international)",
  scaleMax: 5,
  overall: "sum",
  criteria: [
    c("delfRealisation", "Réalisation de la tâche", "task fulfilment across the speaking parts (monologue and interaction)."),
    c("delfLexique", "Lexique", "vocabulary range and control for the level."),
    c("delfMorphosyntaxe", "Morphosyntaxe", "range and accuracy of grammatical structures for the level."),
    c("delfPhonologie", "Maîtrise du système phonologique", "phonological control: sounds, stress, rhythm, and intonation.", true),
  ],
};

// ── Goethe-Zertifikat — A–E bands modelled 0-4, Aussprache (audio), summed ────
const GOE_ERFUELLUNG = c("goetheErfuellung", "Aufgabenerfüllung", "task fulfilment: content, functions, and register across the speaking tasks.");
const GOE_KOHAERENZ = c("goetheKohaerenz", "Kohärenz", "coherence and interaction management.");
const GOE_WORTSCHATZ = c("goetheWortschatz", "Wortschatz", "vocabulary range and control.");
const GOE_STRUKTUREN = c("goetheStrukturen", "Strukturen", "range and control of grammatical structures.");
const GOE_AUSSPRACHE = c("goetheAussprache", "Aussprache", "pronunciation and intonation: sentence melody, word stress, individual sounds.", true);

function goetheSpeaking(level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2"): SpeakingRubricSpec {
  const base = { examinerLabel: "Prüfer/in des Goethe-Zertifikats (Goethe-Institut)", scaleMax: 4, overall: "sum" as const };
  if (level === "A1") {
    // Single holistic criterion; no separate pronunciation band at A1.
    return {
      ...base,
      criteria: [
        c(
          "goetheErfuellung",
          "Erfüllung der Aufgabenstellung und sprachliche Realisierung",
          "overall (holistic) achievement of the A1 speaking tasks and their linguistic realisation.",
        ),
      ],
    };
  }
  if (level === "A2") {
    return {
      ...base,
      criteria: [
        GOE_ERFUELLUNG,
        c("goetheSprache", "Sprache", "language combined: vocabulary and structures for the level."),
        GOE_AUSSPRACHE,
      ],
    };
  }
  // B1–C2: Erfüllung / Kohärenz(-Interaktion) / Wortschatz / Strukturen / Aussprache.
  return { ...base, criteria: [GOE_ERFUELLUNG, GOE_KOHAERENZ, GOE_WORTSCHATZ, GOE_STRUKTUREN, GOE_AUSSPRACHE] };
}

export function speakingRubricSpec(exam: Exam): SpeakingRubricSpec {
  switch (exam) {
    case "KET":
      return cambridgeSpeaking("A2");
    case "PET":
      return cambridgeSpeaking("B1");
    case "FCE":
      return cambridgeSpeaking("B2");
    case "CAE":
      return cambridgeSpeaking("C1");
    case "CPE":
      return cambridgeSpeaking("C2");
    case "IELTS_A":
    case "IELTS_GT":
      return IELTS_SPEAKING;
    case "TOEFL":
      return TOEFL_SPEAKING;
    case "DELE_A1":
      return deleSpeaking("A1");
    case "DELE_A2":
      return deleSpeaking("A2");
    case "DELE_B1":
      return deleSpeaking("B1");
    case "DELE_B2":
      return deleSpeaking("B2");
    case "DELE_C1":
      return deleSpeaking("C1");
    case "DELE_C2":
      return deleSpeaking("C2");
    case "DELF_A1":
    case "DELF_A2":
    case "DELF_B1":
    case "DELF_B2":
    case "DALF_C1":
    case "DALF_C2":
      return DELF_SPEAKING;
    case "GOETHE_A1":
      return goetheSpeaking("A1");
    case "GOETHE_A2":
      return goetheSpeaking("A2");
    case "GOETHE_B1":
      return goetheSpeaking("B1");
    case "GOETHE_B2":
      return goetheSpeaking("B2");
    case "GOETHE_C1":
      return goetheSpeaking("C1");
    case "GOETHE_C2":
      return goetheSpeaking("C2");
  }
}

/** The transcript-graded criteria (everything except the audio one). */
export function speakingTranscriptCriteria(spec: SpeakingRubricSpec): SpeakingRubricCriterion[] {
  return spec.criteria.filter((crit) => !crit.audio);
}

/** The single audio-graded (Pronunciation) criterion, or null if the exam has none (DELE). */
export function speakingAudioCriterion(spec: SpeakingRubricSpec): SpeakingRubricCriterion | null {
  return spec.criteria.find((crit) => crit.audio) ?? null;
}

/** Coerce a raw model band to a whole number within [0, scaleMax]. */
export function clampSpeakingBand(spec: SpeakingRubricSpec, raw: unknown): number {
  const n = typeof raw === "string" ? Number(raw.trim()) : raw;
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(spec.scaleMax, Math.round(n)));
}
