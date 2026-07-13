import { z } from "zod";

export const EXAM_CODES = ["KET", "PET", "FCE", "CAE", "CPE", "IELTS_A", "IELTS_GT", "DELE_A1", "DELE_A2", "DELE_B1", "DELE_B2", "DELE_C1", "DELE_C2", "DELF_A1", "DELF_A2", "DELF_B1", "DELF_B2", "DALF_C1", "DALF_C2", "GOETHE_A1", "GOETHE_A2", "GOETHE_B1", "GOETHE_B2", "GOETHE_C1", "GOETHE_C2", "TOEFL"] as const;
export const examSchema = z.enum(EXAM_CODES);
export type Exam = z.infer<typeof examSchema>;

export const partSchema = z.enum([
  "part1",
  "part2",
  "part3",
  "part4",
  "part5",
  "part6",
  "part7",
  "writing_part1",
  "writing_part2",
  "listening_part1",
  "listening_part2",
  "listening_part3",
  "listening_part4",
  "speaking_part1",
  "speaking_part2",
  "speaking_part3",
  "speaking_part4",
  // IELTS Reading task types (Phase 6.3a). Each is its own homogeneous slug over
  // a passage, mirroring the Cambridge reading_part5-7 precedent. Added one slug
  // per unit so `tsc` stays the completeness checklist for that unit.
  "ielts_reading_tfng",
  "ielts_reading_headings",
  "ielts_reading_completion",
  // IELTS Listening task types (Phase 6.3b).
  "ielts_listening_completion",
  "ielts_listening_mcq",
  // IELTS Speaking parts (Phase 6.4) — live conversational seeds, like the
  // Cambridge speaking_part* slugs but on the IELTS 3-part structure.
  "ielts_speaking_part1",
  "ielts_speaking_part2",
  "ielts_speaking_part3",
  // DELE Reading task types (Phase 6.5) — Spanish reading tasks over a passage,
  // structurally mirroring the Cambridge reading shapes but as their own slugs
  // so the surface conventions/numbering are DELE-specific (not FCE-in-Spanish).
  // matching = Tarea de relacionar; gapped = completar con párrafos; cloze =
  // rellenar huecos con selección múltiple.
  "dele_reading_matching",
  "dele_reading_gapped",
  "dele_reading_cloze",
  // DELE Listening task types (Phase 6.5) — Spanish recordings, synthesized with
  // es-ES voices. mcq = MC over a monologue/dialogue (mirrors ielts_listening_mcq);
  // matching = match short monologues to statements (mirrors listening_part3).
  "dele_listening_mcq",
  "dele_listening_matching",
  // DELE Speaking task types (Phase 6.5) — live simulator seeds with an es-ES
  // examiner voice. monologo = an uninterrupted long turn presenting/arguing a
  // topic (mirrors ielts_speaking_part2's cue card); photo = describe one image
  // then converse with the examiner (mirrors speaking_part2's photo long turn).
  "dele_speaking_monologo",
  "dele_speaking_photo",
  // DELF Reading task types (Phase 6.6) — French reading tasks over a document.
  // mcq = QCM over a text (mirrors reading_part5); matching = associate short
  // texts/people to statements (mirrors reading_part7 / dele_reading_matching).
  "delf_reading_mcq",
  "delf_reading_matching",
  // DELF Listening task types (Phase 6.6) — French recordings, fr-FR voices.
  // mcq = QCM over a recording (mirrors dele_listening_mcq); matching = match
  // short monologues to statements (mirrors dele_listening_matching).
  "delf_listening_mcq",
  "delf_listening_matching",
  // DELF Speaking task types (Phase 6.6) — live simulator seeds, fr-FR examiner.
  // monologue = an uninterrupted long turn (monologue suivi; mirrors the cue card);
  // interaction = examiner-led discussion (exercice en interaction; examiner seed).
  "delf_speaking_monologue",
  "delf_speaking_interaction",
  // Goethe-Zertifikat task types — German tasks, de-DE voices. Shapes mirror the
  // DELF slugs (mcq reading ≈ reading_part5, matching ≈ reading_part7, listening
  // mcq/matching ≈ the DELE/DELF listening pair, monolog = uninterrupted long
  // turn, interaction = examiner-led discussion).
  "goethe_reading_mcq",
  "goethe_reading_matching",
  "goethe_listening_mcq",
  "goethe_listening_matching",
  "goethe_speaking_monolog",
  "goethe_speaking_interaction",
  // TOEFL iBT task types (Phase 6.7) — American-English academic exam, en-US audio.
  // Added one slug per unit so tsc stays the completeness checker for that unit.
  // reading_mcq = academic passage + 10 MC questions (mirrors reading_part5).
  "toefl_reading_mcq",
  // listening_mcq = a lecture or campus conversation + 6 MC questions, en-US audio
  // (mirrors ielts_listening_mcq).
  "toefl_listening_mcq",
  // speaking_independent = a single prepared monologue on an opinion prompt (no
  // conversation; one response then close). Graded on the TOEFL 0-4 speaking rubric.
  "toefl_speaking_independent",
  // speaking_integrated = read a passage + hear a lecture, then a single prepared
  // spoken synthesis. Reuses the integratedSource bundle; single-turn.
  "toefl_speaking_integrated",
]);
export type PartId = z.infer<typeof partSchema>;

const gap8StringRecord = z.object({
  gap1: z.string(),
  gap2: z.string(),
  gap3: z.string(),
  gap4: z.string(),
  gap5: z.string(),
  gap6: z.string(),
  gap7: z.string(),
  gap8: z.string(),
});

const gap8OptionsRecord = z.object({
  gap1: z.array(z.string()).length(4),
  gap2: z.array(z.string()).length(4),
  gap3: z.array(z.string()).length(4),
  gap4: z.array(z.string()).length(4),
  gap5: z.array(z.string()).length(4),
  gap6: z.array(z.string()).length(4),
  gap7: z.array(z.string()).length(4),
  gap8: z.array(z.string()).length(4),
});

export const part1Zod = z.object({
  type: z.literal("use_of_english_part1"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  options: gap8OptionsRecord,
  correctAnswers: gap8StringRecord,
});

export const part2Zod = z.object({
  type: z.literal("use_of_english_part2"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  correctAnswers: gap8StringRecord,
});

export const part3Zod = z.object({
  type: z.literal("use_of_english_part3"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  baseWords: z.object({
    gap1: z.string(),
    gap2: z.string(),
    gap3: z.string(),
    gap4: z.string(),
    gap5: z.string(),
    gap6: z.string(),
    gap7: z.string(),
    gap8: z.string(),
  }),
  lines: z
    .array(
      z.object({
        text: z.string(),
        gapId: z.string().optional(),
        baseWord: z.string().optional(),
      }),
    )
    .optional(),
  correctAnswers: gap8StringRecord,
});

export const part4ItemZod = z.object({
  id: z.string(),
  originalSentence: z.string().min(1),
  keyWord: z.string().min(1),
  startFragment: z.string(),
  endFragment: z.string(),
  correctAnswer: z.string().min(1),
  wordLimit: z.tuple([z.number().int(), z.number().int()]),
});

export const part4Zod = z.object({
  type: z.literal("use_of_english_part4"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  items: z.array(part4ItemZod).length(6),
});

const questionOptionZod = z.object({
  id: z.string(),
  prompt: z.string().optional(),
  options: z.array(z.string()).length(4),
  correctAnswer: z.string(),
});

export const part5Zod = z.object({
  type: z.literal("reading_part5"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  questions: z.array(questionOptionZod).length(6),
});

const gapParagraphZod = z.object({
  id: z.enum(["A", "B", "C", "D", "E", "F", "G"]),
  content: z.string().min(1),
});

export const part6Zod = z.object({
  type: z.literal("reading_part6"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  paragraphs: z.array(gapParagraphZod).length(7),
  correctOrder: z.array(z.enum(["A", "B", "C", "D", "E", "F", "G"])).length(6),
  distractor: z.enum(["A", "B", "C", "D", "E", "F", "G"]),
});

const matchingTextZod = z.object({
  id: z.string(),
  content: z.string().min(1),
});

const matchingPromptZod = z.object({
  id: z.number().int(),
  statement: z.string().min(1),
  correctTextId: z.string(),
});

export const part7Zod = z.object({
  type: z.literal("reading_part7"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  texts: z.array(matchingTextZod).min(4).max(6),
  prompts: z.array(matchingPromptZod).length(10),
});

// ── IELTS Reading Part — True / False / Not Given ──
// One passage + N statements, each judged against the passage. Exact-match
// scored on the verdict string (keyed q1..qN), mirroring reading_part5.
const ieltsTfngVerdict = z.enum(["True", "False", "Not Given"]);

const ieltsReadingStatementZod = z.object({
  id: z.string(),
  text: z.string().min(1),
  correctAnswer: ieltsTfngVerdict,
});

export const ieltsReadingTfngZod = z.object({
  type: z.literal("ielts_reading_tfng"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  passage: z.string().min(1),
  statements: z.array(ieltsReadingStatementZod).length(7),
});

// ── IELTS Reading Part — Matching Headings ──
// A passage split into 6 paragraphs + a heading bank (8-10 options, more than
// paragraphs so distractors exist). Each paragraph carries the id of its correct
// heading. Letter/label-match scored (keyed q1..q6), mirroring reading_part7.
const ieltsHeadingOptionZod = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

const ieltsHeadingParagraphZod = z.object({
  id: z.string().min(1),
  content: z.string().min(1),
  correctHeading: z.string().min(1),
});

export const ieltsReadingHeadingsZod = z.object({
  type: z.literal("ielts_reading_headings"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  paragraphs: z.array(ieltsHeadingParagraphZod).length(6),
  headings: z.array(ieltsHeadingOptionZod).min(8).max(10),
});

// ── IELTS Reading Part — Completion (note / sentence / summary) ──
// A passage + 8 gapped notes, each answered with a word/short phrase taken
// VERBATIM from the passage, within a stated word limit. Fuzzy-scored (norm +
// verifyAlternativeAnswers), keyed gap1..gap8, mirroring use_of_english_part2.
const ieltsCompletionItemZod = z.object({
  id: z.string(),
  textBefore: z.string(),
  textAfter: z.string(),
  answer: z.string().min(1),
});

export const ieltsReadingCompletionZod = z.object({
  type: z.literal("ielts_reading_completion"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  passage: z.string().min(1),
  // Max words per answer (e.g. 2 = "no more than two words").
  wordLimit: z.number().int().min(1).max(3),
  items: z.array(ieltsCompletionItemZod).length(8),
});

// ── DELE Reading — Matching (Tarea de relacionar) ──
// 3-6 short complete texts (people/sources, ids A..F) + 6 statements, each
// matching exactly one text. Reuses the part7 sub-schemas + MultipleMatching
// renderer; scored by correctTextId (keyed prompt1..prompt6).
export const deleReadingMatchingZod = z.object({
  type: z.literal("dele_reading_matching"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  texts: z.array(matchingTextZod).min(3).max(6),
  prompts: z.array(matchingPromptZod).length(6),
});

// ── DELE Reading — Gapped text (completar con párrafos) ──
// Same shape as Cambridge part6 (one text with 6 gaps, 7 candidate paragraphs
// A-G, 1 distractor, correct order). Reuses the GappedText renderer; scored by
// paragraph letter (keyed gap1..gap6).
export const deleReadingGappedZod = z.object({
  type: z.literal("dele_reading_gapped"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  paragraphs: z.array(gapParagraphZod).length(7),
  correctOrder: z.array(z.enum(["A", "B", "C", "D", "E", "F", "G"])).length(6),
  distractor: z.enum(["A", "B", "C", "D", "E", "F", "G"]),
});

// ── DELE Reading — Multiple-choice cloze (rellenar huecos) ──
// Same shape as Cambridge part1 (8 gaps, 4 options each, one correct per gap).
// Reuses the MultipleChoiceCloze renderer; exact-match scored (keyed gap1..gap8).
export const deleReadingClozeZod = z.object({
  type: z.literal("dele_reading_cloze"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  options: gap8OptionsRecord,
  correctAnswers: gap8StringRecord,
});

// ── DELF Reading — QCM (compréhension des écrits, MC over a document) ──
// One French passage + 6 multiple-choice questions. Reuses the part5 sub-schema +
// ReadingMultipleChoice renderer; exact-match scored by option string (q1..q6).
export const delfReadingMcqZod = z.object({
  type: z.literal("delf_reading_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  questions: z.array(questionOptionZod).length(6),
});

// ── DELF Reading — Associer (match short texts/people to statements) ──
// 3-6 short complete French texts (ids A..F) + 6 statements, each matching one
// text. Reuses the part7 sub-schemas + MultipleMatching renderer; scored by
// correctTextId (prompt1..prompt6).
export const delfReadingMatchingZod = z.object({
  type: z.literal("delf_reading_matching"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  texts: z.array(matchingTextZod).min(3).max(6),
  prompts: z.array(matchingPromptZod).length(6),
});

// ── Goethe Reading — Multiple Choice (Lesen, MC over a German text) ──
// One German passage + 6 multiple-choice questions. Reuses the part5 sub-schema +
// ReadingMultipleChoice renderer; exact-match scored by option string (q1..q6).
export const goetheReadingMcqZod = z.object({
  type: z.literal("goethe_reading_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  questions: z.array(questionOptionZod).length(6),
});

// ── Goethe Reading — Zuordnen (match short texts/people to statements) ──
// 3-6 short complete German texts (ids A..F) + 6 statements, each matching one
// text. Reuses the part7 sub-schemas + MultipleMatching renderer; scored by
// correctTextId (prompt1..prompt6).
export const goetheReadingMatchingZod = z.object({
  type: z.literal("goethe_reading_matching"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  texts: z.array(matchingTextZod).min(3).max(6),
  prompts: z.array(matchingPromptZod).length(6),
});

// ── TOEFL Reading — academic passage + multiple choice ──
// One academic passage + 10 four-option MC questions (factual, inference,
// vocabulary-in-context). Reuses the part5 sub-schema + ReadingMultipleChoice
// renderer; exact-match scored by option string (q1..q10).
export const toeflReadingMcqZod = z.object({
  type: z.literal("toefl_reading_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  text: z.string().min(1),
  questions: z.array(questionOptionZod).length(10),
});

// ── TOEFL Integrated source bundle (reading passage + audio lecture) ──
// Carried as an OPTIONAL field on writing_part1 (the chartSpec precedent) for the
// TOEFL integrated task: the candidate reads the passage, hears the lecture, then
// writes a synthesis. The lecture speaker/line shapes mirror the listening
// speaker/line shapes EXACTLY so the listening audio pipeline (listeningSegments
// → collectListeningAudioJobs → SequencePlayer) reuses them with no special path.
// `relations` is internal ground truth (NOT shown to the candidate): how each
// reading point is challenged/supported/extended by the lecture, so the grader
// marks the synthesis against a known relationship rather than guessing. Reused
// by toefl_speaking_integrated (U8) too.
const integratedLectureSpeakerZod = z.object({
  id: z.string().min(1),
  role: z.string().min(1),
  voiceId: z.string().min(1).optional(),
});

const integratedLectureLineZod = z.object({
  speakerId: z.string().min(1),
  text: z.string().min(1),
});

const integratedRelationZod = z.object({
  readingPoint: z.string().min(1),
  lectureResponse: z.string().min(1),
  relationship: z.enum(["challenges", "supports", "extends"]),
});

export const integratedSourceZod = z.object({
  passage: z.string().min(1),
  lectureSpeaker: integratedLectureSpeakerZod,
  lectureLines: z.array(integratedLectureLineZod).min(1),
  relations: z.array(integratedRelationZod).min(2).max(4),
});
export type IntegratedSource = z.infer<typeof integratedSourceZod>;

const writingGenreEnum = z.enum([
  "note",
  "story",
  "email",
  "letter",
  "article",
  "essay",
  "discursive_essay",
  "proposal",
  "report",
  "review",
  "chart_description",
  // TOEFL iBT writing tasks (Phase 6.7): integrated_summary = the read+listen
  // synthesis (Task 1); academic_discussion = the "Writing for an Academic
  // Discussion" contribution (Task 2). Both reuse the writing_part1/part2 path.
  "integrated_summary",
  "academic_discussion",
]);

// IELTS Academic Writing Task 1: structured chart data the app renders as a
// deterministic SVG. Generated as DATA (not a drawn image) so the values are
// known ground truth the grader can check the candidate's description against.
const chartSeriesZod = z.object({
  name: z.string(),
  values: z.array(z.number()),
});

export const chartSpecZod = z.object({
  chartType: z.enum(["bar", "line", "pie", "table"]),
  title: z.string().min(1),
  // x-axis / row labels (categories). Each series.values aligns to these.
  categories: z.array(z.string().min(1)).min(1),
  series: z.array(chartSeriesZod).min(1),
  xLabel: z.string().optional(),
  yLabel: z.string().optional(),
  unit: z.string().optional(),
});
export type ChartSpec = z.infer<typeof chartSpecZod>;

const writingSourceTextZod = z.object({
  id: z.string(),
  content: z.string().min(1),
});

const writingCommon = {
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  genre: writingGenreEnum,
  prompt: z.string().min(1),
  wordRange: z.tuple([z.number().int(), z.number().int()]),
  sourceTexts: z.array(writingSourceTextZod).optional(),
  taskTitle: z.string().optional(),
  taskContext: z.string().optional(),
  taskPoints: z.array(z.string()).optional(),
  finalInstruction: z.string().optional(),
  picturePrompts: z.array(z.string()).optional(),
};

export const writingPart1Zod = z.object({
  type: z.literal("writing_part1"),
  ...writingCommon,
  // Present only for IELTS Academic Task 1 (chart_description genre).
  chartSpec: chartSpecZod.optional(),
  // Present only for the TOEFL integrated task (integrated_summary genre): the
  // reading passage + audio lecture the candidate synthesises.
  integratedSource: integratedSourceZod.optional(),
});

export const writingPart2Zod = z.object({
  type: z.literal("writing_part2"),
  ...writingCommon,
});

const listeningSpeakerZod = z.object({
  id: z.string().min(1),
  role: z.string().min(1),
  // Assigned at generation time (random British voice); optional for
  // backward compatibility with exercises stored before this was added.
  voiceId: z.string().min(1).optional(),
});

const listeningLineZod = z.object({
  speakerId: z.string().min(1),
  text: z.string().min(1),
});

export const listeningExtractZod = z.object({
  id: z.string().min(1),
  contextPrompt: z.string().min(1),
  speakers: z.array(listeningSpeakerZod).min(1).max(4),
  lines: z.array(listeningLineZod).min(1),
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(3),
  correctAnswer: z.string().min(1),
});

export const listeningPart1Zod = z.object({
  type: z.literal("listening_part1"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  extracts: z.array(listeningExtractZod).length(8),
});

// ── Listening Part 2 — sentence completion ──
// One monologue (speaker + lines) plus 10 on-screen sentence-completion notes,
// each missing a word/short phrase spoken verbatim in the monologue.
const listeningSentenceZod = z.object({
  textBefore: z.string(),
  textAfter: z.string(),
  answer: z.string().min(1),
});

export const listeningPart2Zod = z.object({
  type: z.literal("listening_part2"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speaker: listeningSpeakerZod,
  lines: z.array(listeningLineZod).min(1),
  sentences: z.array(listeningSentenceZod).length(10),
});

// ── Listening Part 3 — multiple matching ──
// Five short monologues (distinct speakers/voices) each matched to one of eight
// statement options (A-H). Three options are distractors.
const matchOptionLetter = z.enum(["A", "B", "C", "D", "E", "F", "G", "H"]);

const listeningMatchExtractZod = z.object({
  id: z.string().min(1),
  speaker: listeningSpeakerZod,
  lines: z.array(listeningLineZod).min(1),
  correctOption: matchOptionLetter,
});

export const listeningPart3Zod = z.object({
  type: z.literal("listening_part3"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  options: z.array(z.string().min(1)).length(8),
  extracts: z.array(listeningMatchExtractZod).length(5),
});

// ── Listening Part 4 — multiple choice over an interview ──
// One interview/discussion (two speakers) with seven 3-option questions.
const listeningQuestionZod = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(3),
  correctAnswer: z.string().min(1),
});

export const listeningPart4Zod = z.object({
  type: z.literal("listening_part4"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(listeningSpeakerZod).length(2),
  lines: z.array(listeningLineZod).min(1),
  questions: z.array(listeningQuestionZod).length(7),
});

// ── Speaking Parts 1 & 2 — real-time conversational simulator (session seeds) ──
// A speaking "exercise" is a SEED for the live loop, not a static item set. The
// examiner turns are generated live (speakingTurnAction) and the attempt is
// graded holistically (gradeSpeakingAction) — so there are no per-item keys.

export const speakingPart1Zod = z.object({
  type: z.literal("speaking_part1"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  // The examiner persona the TTS voice + turn generator should embody.
  examinerPersona: z.string().min(1),
  // The first thing the examiner says/asks to open the interview.
  openingQuestion: z.string().min(1),
  // Themes the examiner may steer the interview through (Part 1 = personal Qs).
  questionThemes: z.array(z.string().min(1)).min(1),
});

const speakingImageZod = z.object({
  // The scene description the image was generated from (also the text fallback).
  prompt: z.string().min(1),
  // Public speaking-media CDN URL; empty when synthesis failed (degraded mode).
  url: z.string(),
});

export const speakingPart2Zod = z.object({
  type: z.literal("speaking_part2"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  theme: z.string().min(1),
  // The long-turn instruction the examiner reads (compare the two photos + ...).
  longTurnInstruction: z.string().min(1),
  // One follow-up the examiner asks after the ~1-minute long turn.
  followUpQuestion: z.string().min(1),
  // Two contrasting photos on the theme; url may be "" in degraded (text) mode.
  images: z.array(speakingImageZod).length(2),
});

// Speaking Part 3 — collaborative task. The examiner presents a central question
// and five written prompts (the mind map); the candidate discusses them with a
// simulated AI peer, then the examiner asks the pair to agree a decision.
export const speakingPart3Zod = z.object({
  type: z.literal("speaking_part3"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  // The simulated second candidate the user discusses the task WITH.
  peerPersona: z.string().min(1),
  // The mind-map central question the discussion revolves around.
  centralQuestion: z.string().min(1),
  // The examiner's read-aloud instruction that opens the collaborative phase.
  collaborativeInstruction: z.string().min(1),
  // Exactly five short prompt ideas around the central question.
  prompts: z.array(z.string().min(1)).length(5),
  // The decision the examiner asks the pair to reach after ~2 minutes.
  decisionQuestion: z.string().min(1),
});

// Speaking Part 4 — discussion. Examiner-led broader/abstract questions related
// to the Part 3 topic. Same shape as Part 1; the depth lives in the content.
export const speakingPart4Zod = z.object({
  type: z.literal("speaking_part4"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

// ── IELTS Speaking (Phase 6.4) — live conversational simulator seeds ──
// IELTS Speaking has three parts: Part 1 introduction & interview (examiner-led
// everyday questions), Part 2 the cue-card long turn (a topic card the candidate
// speaks on uninterrupted for up to two minutes, then a short round-off
// question), and Part 3 a two-way discussion of abstract questions linked to the
// Part 2 topic. Parts 1 & 3 reuse the examiner-led seed shape; Part 2 is the cue
// card (no photos). Graded holistically on the IELTS 9-band speaking rubric.
export const ieltsSpeakingPart1Zod = z.object({
  type: z.literal("ielts_speaking_part1"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

export const ieltsSpeakingPart2Zod = z.object({
  type: z.literal("ielts_speaking_part2"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  // The cue-card heading the candidate must speak about ("Describe a ...").
  topicCard: z.string().min(1),
  // The "You should say:" bullet prompts shown on the cue card.
  bulletPrompts: z.array(z.string().min(1)).min(3).max(5),
  // The short round-off question the examiner asks after the long turn.
  roundOffQuestion: z.string().min(1),
});

export const ieltsSpeakingPart3Zod = z.object({
  type: z.literal("ielts_speaking_part3"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

// ── DELE Speaking — Monólogo (Tarea 1: present/argue a topic) ──
// An uninterrupted Spanish long turn from a topic + guiding points, then a single
// round-off question. Mirrors the IELTS cue-card shape; deterministic pacing.
export const deleSpeakingMonologoZod = z.object({
  type: z.literal("dele_speaking_monologo"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  // The topic/proposal heading the candidate speaks about (in Spanish).
  topicCard: z.string().min(1),
  // The guiding points shown on the task card.
  bulletPrompts: z.array(z.string().min(1)).min(3).max(5),
  // The short round-off question the examiner asks after the long turn.
  roundOffQuestion: z.string().min(1),
});

// ── DELE Speaking — Descripción de foto (Tarea 2: describe a photo + converse) ──
// Describe ONE photo, then a short examiner-led conversation. Mirrors the
// Cambridge photo long turn but with a single image.
export const deleSpeakingPhotoZod = z.object({
  type: z.literal("dele_speaking_photo"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  theme: z.string().min(1),
  // The examiner's read-aloud instruction (describe the photo + a question).
  longTurnInstruction: z.string().min(1),
  // One follow-up the examiner asks after the description.
  followUpQuestion: z.string().min(1),
  // A single photo on the theme; url may be "" in degraded (text) mode.
  images: z.array(speakingImageZod).length(1),
});

// ── IELTS Listening — Completion (form / note / sentence) ──
// A conversation (Section 1, up to 2 speakers) or monologue (Section 4, 1
// speaker) + 10 gapped notes answered with words heard verbatim. Reuses the
// listening speaker/line shapes + the audio pipeline. Fuzzy-scored gap1..gap10.
const ieltsListeningItemZod = z.object({
  textBefore: z.string(),
  textAfter: z.string(),
  answer: z.string().min(1),
});

export const ieltsListeningCompletionZod = z.object({
  type: z.literal("ielts_listening_completion"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(listeningSpeakerZod).min(1).max(2),
  lines: z.array(listeningLineZod).min(1),
  items: z.array(ieltsListeningItemZod).length(10),
});

// ── IELTS Listening — Multiple Choice (Sections 2/3) ──
// A monologue or discussion (1-3 speakers) + 6 multiple-choice questions.
// Exact-match scored by option string (keyed q1..q6), mirroring listening_part4.
const ieltsListeningMcqQuestionZod = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).min(3).max(4),
  correctAnswer: z.string().min(1),
});

export const ieltsListeningMcqZod = z.object({
  type: z.literal("ielts_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(listeningSpeakerZod).min(1).max(3),
  lines: z.array(listeningLineZod).min(1),
  questions: z.array(ieltsListeningMcqQuestionZod).length(6),
});

// ── DELE Listening — Multiple Choice (Comprensión auditiva) ──
// A Spanish monologue or dialogue (1-3 speakers) + 6 multiple-choice questions.
// Exact-match scored by option string (keyed q1..q6); reuses the IELTS MCQ shape
// + renderer. Synthesized with es-ES voices (KTD5).
export const deleListeningMcqZod = z.object({
  type: z.literal("dele_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(listeningSpeakerZod).min(1).max(3),
  lines: z.array(listeningLineZod).min(1),
  questions: z.array(ieltsListeningMcqQuestionZod).length(6),
});

// ── DELE Listening — Matching (relacionar locutores con enunciados) ──
// Five short Spanish monologues (distinct speakers) each matched to one of eight
// statement options (A-H); three options are distractors. Letter-match scored
// (keyed prompt1..promptN); reuses the listening_part3 shape + renderer.
export const deleListeningMatchingZod = z.object({
  type: z.literal("dele_listening_matching"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  options: z.array(z.string().min(1)).length(8),
  extracts: z.array(listeningMatchExtractZod).length(5),
});

// ── DELF Listening — QCM (compréhension de l'oral) ──
// A French monologue/dialogue (1-3 speakers) + 6 MC questions. Mirrors
// deleListeningMcqZod; fr-FR voices. Exact-match scored (q1..q6).
export const delfListeningMcqZod = z.object({
  type: z.literal("delf_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(listeningSpeakerZod).min(1).max(3),
  lines: z.array(listeningLineZod).min(1),
  questions: z.array(ieltsListeningMcqQuestionZod).length(6),
});

// ── DELF Listening — Associer (match speakers to statements) ──
// Five short French monologues → 8 statement options (A-H), 3 distractors.
// Mirrors deleListeningMatchingZod; letter-match scored (prompt1..promptN).
export const delfListeningMatchingZod = z.object({
  type: z.literal("delf_listening_matching"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  options: z.array(z.string().min(1)).length(8),
  extracts: z.array(listeningMatchExtractZod).length(5),
});

// ── DELF Speaking — Monologue suivi (present/argue a topic) ──
// An uninterrupted French long turn from a topic + guiding points, then a single
// round-off question. Mirrors the cue-card shape; deterministic pacing.
export const delfSpeakingMonologueZod = z.object({
  type: z.literal("delf_speaking_monologue"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  topicCard: z.string().min(1),
  bulletPrompts: z.array(z.string().min(1)).min(3).max(5),
  roundOffQuestion: z.string().min(1),
});

// ── Goethe Listening — Multiple Choice (Hören) ──
// A German monologue/dialogue (1-3 speakers) + 6 MC questions. Mirrors
// delfListeningMcqZod; de-DE voices. Exact-match scored (q1..q6).
export const goetheListeningMcqZod = z.object({
  type: z.literal("goethe_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(listeningSpeakerZod).min(1).max(3),
  lines: z.array(listeningLineZod).min(1),
  questions: z.array(ieltsListeningMcqQuestionZod).length(6),
});

// ── Goethe Listening — Zuordnen (match speakers to statements) ──
// Five short German monologues → 8 statement options (A-H), 3 distractors.
// Mirrors delfListeningMatchingZod; letter-match scored (prompt1..promptN).
export const goetheListeningMatchingZod = z.object({
  type: z.literal("goethe_listening_matching"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  options: z.array(z.string().min(1)).length(8),
  extracts: z.array(listeningMatchExtractZod).length(5),
});

// ── Goethe Speaking — Monolog (present a topic, uninterrupted long turn) ──
// An uninterrupted German long turn from a topic + guiding points, then a single
// round-off question. Mirrors delfSpeakingMonologueZod; deterministic pacing.
export const goetheSpeakingMonologZod = z.object({
  type: z.literal("goethe_speaking_monolog"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  topicCard: z.string().min(1),
  bulletPrompts: z.array(z.string().min(1)).min(3).max(5),
  roundOffQuestion: z.string().min(1),
});

// ── TOEFL Listening — Multiple Choice (lecture or campus conversation) ──
// A lecture (1 speaker) or campus conversation (2-3 speakers) + 6 MC questions.
// Reuses the IELTS listening MCQ shapes + renderer; en-US voices. Exact-match
// scored by option string (q1..q6).
export const toeflListeningMcqZod = z.object({
  type: z.literal("toefl_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(listeningSpeakerZod).min(1).max(3),
  lines: z.array(listeningLineZod).min(1),
  questions: z.array(ieltsListeningMcqQuestionZod).length(6),
});

// ── TOEFL Speaking — Independent (single prepared monologue) ──
// A single opinion/preference prompt the candidate speaks about for ~45s after a
// short preparation. No conversation: one response, then the examiner closes
// (maxCandidateTurns 1). Graded on the TOEFL 0-4 speaking rubric.
export const toeflSpeakingIndependentZod = z.object({
  type: z.literal("toefl_speaking_independent"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  // The question/prompt the candidate must respond to (e.g. "Some people prefer
  // to study alone. Others prefer to study in a group. Which do you prefer? Why?").
  prompt: z.string().min(1),
  // The examiner persona/voice framing (kept for parity with the other seeds).
  examinerPersona: z.string().min(1),
});

// ── TOEFL Speaking — Integrated (read + listen, then a single spoken response) ──
// Reuses the integratedSource bundle (passage + audio lecture); the candidate
// reads + listens, then speaks ONE synthesis for ~60s. Single-turn (no
// conversation). Graded on the TOEFL 0-4 speaking rubric.
export const toeflSpeakingIntegratedZod = z.object({
  type: z.literal("toefl_speaking_integrated"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  // The spoken instruction the examiner reads before the candidate responds.
  prompt: z.string().min(1),
  examinerPersona: z.string().min(1),
  integratedSource: integratedSourceZod,
});

// ── DELF Speaking — Exercice en interaction (examiner-led discussion) ──
// Examiner-led French discussion seed (same shape as the examiner-led parts).
export const delfSpeakingInteractionZod = z.object({
  type: z.literal("delf_speaking_interaction"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

// ── Goethe Speaking — Gespräch (examiner-led discussion) ──
// Examiner-led German discussion seed (same shape as the examiner-led parts).
export const goetheSpeakingInteractionZod = z.object({
  type: z.literal("goethe_speaking_interaction"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

export const exerciseSchema = z.discriminatedUnion("type", [
  part1Zod,
  part2Zod,
  part3Zod,
  part4Zod,
  part5Zod,
  part6Zod,
  part7Zod,
  ieltsReadingTfngZod,
  ieltsReadingHeadingsZod,
  ieltsReadingCompletionZod,
  writingPart1Zod,
  writingPart2Zod,
  listeningPart1Zod,
  listeningPart2Zod,
  listeningPart3Zod,
  listeningPart4Zod,
  ieltsListeningCompletionZod,
  ieltsListeningMcqZod,
  speakingPart1Zod,
  speakingPart2Zod,
  speakingPart3Zod,
  speakingPart4Zod,
  ieltsSpeakingPart1Zod,
  ieltsSpeakingPart2Zod,
  ieltsSpeakingPart3Zod,
  deleReadingMatchingZod,
  deleReadingGappedZod,
  deleReadingClozeZod,
  deleListeningMcqZod,
  deleListeningMatchingZod,
  deleSpeakingMonologoZod,
  deleSpeakingPhotoZod,
  delfReadingMcqZod,
  delfReadingMatchingZod,
  delfListeningMcqZod,
  delfListeningMatchingZod,
  delfSpeakingMonologueZod,
  delfSpeakingInteractionZod,
  goetheReadingMcqZod,
  goetheReadingMatchingZod,
  goetheListeningMcqZod,
  goetheListeningMatchingZod,
  goetheSpeakingMonologZod,
  goetheSpeakingInteractionZod,
  toeflReadingMcqZod,
  toeflListeningMcqZod,
  toeflSpeakingIndependentZod,
  toeflSpeakingIntegratedZod,
]);

export type Exercise = z.infer<typeof exerciseSchema>;

/**
 * Maps a discriminated `Exercise["type"]` to the `PartId` slug used in routes
 * and the `history.part` column. Most types equal their slug; only the
 * use-of-english/reading types are remapped. Client-safe (this module has no
 * server-only imports), so both server actions and client components can reuse
 * it instead of re-deriving the slug.
 */
export const partIdByType: Record<Exercise["type"], PartId> = {
  use_of_english_part1: "part1",
  use_of_english_part2: "part2",
  use_of_english_part3: "part3",
  use_of_english_part4: "part4",
  reading_part5: "part5",
  reading_part6: "part6",
  reading_part7: "part7",
  ielts_reading_tfng: "ielts_reading_tfng",
  ielts_reading_headings: "ielts_reading_headings",
  ielts_reading_completion: "ielts_reading_completion",
  writing_part1: "writing_part1",
  writing_part2: "writing_part2",
  listening_part1: "listening_part1",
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

export type WritingExercise = z.infer<typeof writingPart1Zod> | z.infer<typeof writingPart2Zod>;
export type SpeakingExercise =
  | z.infer<typeof speakingPart1Zod>
  | z.infer<typeof speakingPart2Zod>
  | z.infer<typeof speakingPart3Zod>
  | z.infer<typeof speakingPart4Zod>
  | z.infer<typeof ieltsSpeakingPart1Zod>
  | z.infer<typeof ieltsSpeakingPart2Zod>
  | z.infer<typeof ieltsSpeakingPart3Zod>
  | z.infer<typeof deleSpeakingMonologoZod>
  | z.infer<typeof deleSpeakingPhotoZod>
  | z.infer<typeof delfSpeakingMonologueZod>
  | z.infer<typeof delfSpeakingInteractionZod>
  | z.infer<typeof goetheSpeakingMonologZod>
  | z.infer<typeof goetheSpeakingInteractionZod>
  | z.infer<typeof toeflSpeakingIndependentZod>
  | z.infer<typeof toeflSpeakingIntegratedZod>;
