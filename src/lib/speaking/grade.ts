import "server-only";

import { z } from "zod";
import { chatJson, withAiSlot } from "@/lib/gemini/client";
import type { Exam, SpeakingExercise } from "@/lib/exercises/types";
import {
  speakingRubricSpec,
  speakingTranscriptCriteria,
  speakingAudioCriterion,
  clampSpeakingBand,
  type SpeakingRubricSpec,
} from "@/lib/exercises/speakingRubric";
import { assessPronunciation } from "@/lib/azure/pronunciation";
import { computeFluency } from "@/lib/speaking/fluency";
import { examVoiceLocale, languageProfile } from "@/lib/exams/registry";
import { SPEAKING_FRAMES } from "@/lib/speaking/persona";

// Speaking is assessed on four analytical scales (rubric per exam): three graded
// from the transcript and Pronunciation from the candidate's recorded audio.
// Bands are stored in a generic `bands` map keyed by the rubric criterion id, so
// Cambridge (0-5) and IELTS (0-9) share one representation. Old rows that stored
// the four Cambridge bands as top-level fields are lifted into `bands` on read.

// One short annotation per candidate turn (grammar/vocabulary or fluency point).
const turnFeedbackShape = z.object({
  candidateText: z.string(),
  note: z.string(),
});

// Per-word pronunciation accuracy from Azure assessment (the heatmap). Defaulted
// so old feedback rows (pre-Phase-4) still parse.
const pronWordShape = z.object({
  word: z.string(),
  accuracy: z.number(), // 0-100
  errorType: z.string().default("None"),
});

// Fluency & pacing metrics from the same assessment timestamps.
const fluencyShape = z.object({
  wpm: z.number(),
  pauseRatio: z.number(),
  fillerRate: z.number(),
  fillerCount: z.number().default(0),
  wordCount: z.number().default(0),
});

// Back-compat: pre-rubric rows stored the four Cambridge bands as top-level
// number fields (grammarVocabulary / discourseManagement / pronunciation /
// interactiveCommunication). Lift them into the generic `bands` map keyed by the
// same ids so a stored Cambridge attempt parses and renders identically.
const LEGACY_BAND_KEYS = [
  "grammarVocabulary",
  "discourseManagement",
  "pronunciation",
  "interactiveCommunication",
] as const;

function liftLegacySpeakingFeedback(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const v = value as Record<string, unknown>;
  if (v.bands && typeof v.bands === "object") return value; // already the new shape
  const bands: Record<string, number> = {};
  for (const key of LEGACY_BAND_KEYS) {
    if (typeof v[key] === "number") bands[key] = v[key] as number;
  }
  if (Object.keys(bands).length === 0) return value;
  return { ...v, bands };
}

export const speakingFeedbackSchema = z.preprocess(
  liftLegacySpeakingFeedback,
  z.object({
    // criterion id -> band (Cambridge ids 0-5; IELTS ids 0-9).
    bands: z.record(z.string(), z.number()).default({}),
    // criterion id -> short notes.
    notes: z.record(z.string(), z.array(z.string())).default({}),
    overall: z.string().default(""),
    // Per-candidate-turn annotations for the transcript view.
    turnFeedback: z.array(turnFeedbackShape).default([]),
    // Per-word pronunciation heatmap + fluency, from Azure assessment (Phase 4).
    pronunciationDetail: z.array(pronWordShape).default([]),
    fluency: fluencyShape.nullable().default(null),
    // False when the audio-based pronunciation pass was unavailable; the
    // Pronunciation criterion is then excluded from the total.
    pronunciationAvailable: z.boolean().default(true),
    accepted: z.boolean().default(true),
  }),
);

export type SpeakingFeedback = z.infer<typeof speakingFeedbackSchema>;

const GRADE_TIMEOUT_MS = Number(process.env.AI_SPEAKING_TIMEOUT_MS ?? "60000");
const PRONUNCIATION_MODEL = process.env.SPEAKING_PRONUNCIATION_MODEL ?? "google/gemini-3.5-flash";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function gradeSignal() {
  const ms = Number.isFinite(GRADE_TIMEOUT_MS) ? GRADE_TIMEOUT_MS : 60000;
  return AbortSignal.timeout(ms);
}

// Which criteria count toward the total: the Pronunciation criterion drops out
// when the audio pass was unavailable.
function countedCriteria(spec: SpeakingRubricSpec, pronunciationAvailable: boolean) {
  return spec.criteria.filter((c) => !(c.audio && !pronunciationAvailable));
}

export function speakingMaxBand(feedback: SpeakingFeedback, spec: SpeakingRubricSpec): number {
  const counted = countedCriteria(spec, feedback.pronunciationAvailable);
  return spec.overall === "sum" ? spec.scaleMax * counted.length : spec.scaleMax;
}

export function speakingTotalBand(feedback: SpeakingFeedback, spec: SpeakingRubricSpec): number {
  const counted = countedCriteria(spec, feedback.pronunciationAvailable);
  const values = counted.map((c) => feedback.bands[c.id] ?? 0);
  const sum = values.reduce((a, b) => a + b, 0);
  if (spec.overall === "sum") return sum;
  const avg = values.length ? sum / values.length : 0;
  if (spec.overall === "average") return Math.round(avg); // nearest whole point (TOEFL 0-4)
  return Math.round(avg * 2) / 2; // nearest half band (IELTS)
}

export interface AudioClip {
  base64: string;
  // Container the recording was made in (browser MediaRecorder default: webm).
  format: string;
}

// Loose transcript parse: the model returns criterion-keyed bands + notes; we
// clamp per the spec's scale afterwards.
const transcriptShape = z.object({
  bands: z.record(z.string(), z.number()).default({}),
  overall: z.string().default(""),
  notes: z.record(z.string(), z.array(z.string())).default({}),
  turnFeedback: z.array(turnFeedbackShape).default([]),
});

function partLabel(exercise: SpeakingExercise): string {
  switch (exercise.type) {
    case "speaking_part1":
      return "Speaking Part 1 (interview)";
    case "speaking_part2":
      return "Speaking Part 2 (long turn over two photos)";
    case "speaking_part3":
      return "Speaking Part 3 (collaborative task with another candidate)";
    case "speaking_part4":
      return "Speaking Part 4 (discussion)";
    case "ielts_speaking_part1":
      return "IELTS Speaking Part 1 (introduction and interview)";
    case "ielts_speaking_part2":
      return "IELTS Speaking Part 2 (individual long turn from a cue card)";
    case "ielts_speaking_part3":
      return "IELTS Speaking Part 3 (two-way discussion)";
    case "dele_speaking_monologo":
      return "DELE Expresión oral Tarea 1 (monólogo)";
    case "dele_speaking_photo":
      return "DELE Expresión oral Tarea 2 (descripción de una fotografía)";
    case "delf_speaking_monologue":
      return "DELF Production orale (monologue suivi)";
    case "delf_speaking_interaction":
      return "DELF Production orale (exercice en interaction)";
    case "goethe_speaking_monolog":
      return "Goethe-Zertifikat Sprechen (Monolog — ein Thema präsentieren)";
    case "goethe_speaking_interaction":
      return "Goethe-Zertifikat Sprechen (Gespräch mit dem Prüfer)";
    case "toefl_speaking_independent":
      return "TOEFL Speaking (independent task — a single prepared response)";
    case "toefl_speaking_integrated":
      return "TOEFL Speaking (integrated task — synthesise a reading and a lecture)";
  }
}

function transcriptLabel(role: "examiner" | "candidate" | "peer"): string {
  if (role === "examiner") return "Examiner";
  if (role === "peer") return "Other candidate";
  return "Candidate";
}

async function gradeTranscript(
  spec: SpeakingRubricSpec,
  exam: Exam,
  exercise: SpeakingExercise,
  transcript: Array<{ role: "examiner" | "candidate" | "peer"; text: string }>,
  completenessNote: string,
) {
  const convo = transcript.map((t) => `${transcriptLabel(t.role)}: ${t.text}`).join("\n");
  const criteria = speakingTranscriptCriteria(spec);
  const criteriaLines = criteria.map((c) => `- ${c.id}: ${c.description}`).join("\n");
  const bandsShape = criteria.map((c) => `"${c.id}":0-${spec.scaleMax}`).join(",");
  const notesShape = criteria.map((c) => `"${c.id}":[]`).join(",");

  // Non-English exams (DELE/DELF) supply a taught-language examiner identity + an
  // output-language instruction via the profile; English exams use the rubric
  // spec's label and add no note.
  const profile = languageProfile(exam);
  const examinerLabel = profile.examinerLabel ?? spec.examinerLabel;
  // TOEFL integrated speaking: give the grader the sources + ground-truth relations
  // so Topic Development is marked on whether the response accurately synthesises
  // how the lecture relates to the reading (not on a guess).
  const integratedNote =
    exercise.type === "toefl_speaking_integrated"
      ? [
          "This is a TOEFL INTEGRATED speaking task: the candidate had to summarise how the lecture relates to the reading. Mark Topic Development on accurate, complete coverage of each lecture point AND its relationship to the reading; penalise missing points or inaccurate synthesis.",
          `READING PASSAGE:\n${exercise.integratedSource.passage}`,
          `LECTURE TRANSCRIPT:\n${exercise.integratedSource.lectureLines.map((l) => l.text).join(" ")}`,
          `GROUND-TRUTH RELATIONS:\n${exercise.integratedSource.relations
            .map((r, i) => `  ${i + 1}. ${r.readingPoint} → lecture ${r.relationship}: ${r.lectureResponse}`)
            .join("\n")}`,
        ]
      : [];
  const prompt = [
    `You are a certified ${examinerLabel} grading ${partLabel(exercise)} for the ${exam} exam.`,
    ...(profile.speakingGradeNote ? [profile.speakingGradeNote] : []),
    ...integratedNote,
    "Assess ONLY the Candidate's spoken contributions in the transcript below. The Examiner and Other candidate lines are context only — never score them.",
    `Use the official analytical scales, each 0-${spec.scaleMax}:`,
    criteriaLines,
    "Give 1-3 short, specific notes per scale (cite candidate wording). Be fair to the level; do not over-penalise transcription artefacts.",
    completenessNote,
    "Also provide turnFeedback: for EACH of the Candidate's turns, in order, one short annotation (max 25 words) naming the main grammar/vocabulary or fluency point (a strength or a fix). Put a few quoted words of that turn in candidateText. Skip examiner and other-candidate turns.",
    "",
    "Transcript:",
    convo,
    "",
    `Return ONLY JSON: {"bands":{${bandsShape}},"overall":"one-paragraph summary","notes":{${notesShape}},"turnFeedback":[{"candidateText":"...","note":"..."}]}`,
  ].join("\n");

  const requestGrade = async (requestPrompt: string) => {
    const raw = await chatJson<unknown>({
      prompt: requestPrompt,
      temperature: 0.2,
      maxTokens: 1200,
      signal: gradeSignal(),
    });
    return transcriptShape.parse(raw);
  };

  let parsed = await requestGrade(prompt);
  const missingBandIds = criteria
    .filter((c) => !Object.prototype.hasOwnProperty.call(parsed.bands, c.id))
    .map((c) => c.id);
  const hasCandidateLanguage = transcript.some(
    (turn) => turn.role === "candidate" && wordCount(turn.text) > 0,
  );
  const zeroBandIds = hasCandidateLanguage
    ? criteria.filter((c) => clampSpeakingBand(spec, parsed.bands[c.id]) === 0).map((c) => c.id)
    : [];

  // A zero is valid for silence, but suspicious when the transcript contains
  // assessable candidate language. Ask the grader to audit its own output once
  // instead of silently saving a score that contradicts its written feedback.
  if (missingBandIds.length > 0 || zeroBandIds.length > 0) {
    const concerns = [
      missingBandIds.length > 0
        ? `Missing required band keys: ${missingBandIds.join(", ")}.`
        : "",
      zeroBandIds.length > 0
        ? `Zero bands despite assessable candidate language: ${zeroBandIds.join(", ")}.`
        : "",
    ]
      .filter(Boolean)
      .join(" ");
    parsed = await requestGrade(
      [
        prompt,
        "",
        "AUDIT REQUIRED: Re-check the previous grading JSON against the transcript and your own notes.",
        concerns,
        `Previous JSON: ${JSON.stringify(parsed)}`,
        "A band of 0 means there is no assessable evidence for that criterion. Keep 0 only when the transcript genuinely justifies it; otherwise correct the band.",
        `Return every exact criterion key (${criteria.map((c) => c.id).join(", ")}) in both bands and notes, with notes and overall consistent with the numbers.`,
      ].join("\n"),
    );
  }

  const stillMissingBandIds = criteria
    .filter((c) => !Object.prototype.hasOwnProperty.call(parsed.bands, c.id))
    .map((c) => c.id);
  if (stillMissingBandIds.length > 0) {
    throw new Error(`Speaking grader omitted required bands: ${stillMissingBandIds.join(", ")}`);
  }

  const bands: Record<string, number> = {};
  const notes: Record<string, string[]> = {};
  for (const c of criteria) {
    bands[c.id] = clampSpeakingBand(spec, parsed.bands[c.id]);
    notes[c.id] = parsed.notes[c.id] ?? [];
  }
  return { bands, notes, overall: parsed.overall, turnFeedback: parsed.turnFeedback };
}

function stripFence(text: string): string {
  const t = text.trim();
  return t.startsWith("```") ? t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim() : t;
}

const pronunciationShape = z.object({
  pronunciation: z.number(),
  notes: z.array(z.string()).default([]),
});

async function gradePronunciation(
  spec: SpeakingRubricSpec,
  exam: Exam,
  clips: AudioClip[],
): Promise<{ pronunciation: number; notes: string[] }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured.");
  if (clips.length === 0) throw new Error("No audio clips to assess.");

  const examinerLabel = languageProfile(exam).examinerLabel ?? spec.examinerLabel;
  const content: Array<Record<string, unknown>> = [
    {
      type: "text",
      text: [
        `You are a ${examinerLabel} for the ${exam} exam. Listen to the candidate audio and rate ONLY Pronunciation on the 0-${spec.scaleMax} scale (individual sounds, word + sentence stress, intonation, intelligibility).`,
        "Be fair to the level. Give 1-3 short specific notes.",
        `Return ONLY JSON: {"pronunciation":0-${spec.scaleMax},"notes":["..."]}`,
      ].join("\n"),
    },
    ...clips.map((clip) => ({
      type: "input_audio",
      input_audio: { data: clip.base64, format: clip.format },
    })),
  ];

  return withAiSlot(async () => {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "Nexas Work",
      },
      body: JSON.stringify({
        model: PRONUNCIATION_MODEL,
        messages: [{ role: "user", content }],
        temperature: 0.2,
        response_format: { type: "json_object" },
      }),
      signal: gradeSignal(),
    });
    if (!response.ok) {
      throw new Error(`Pronunciation model ${response.status}: ${(await response.text()).slice(0, 200)}`);
    }
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = data.choices?.[0]?.message?.content ?? "";
    const parsed = pronunciationShape.parse(JSON.parse(stripFence(text)));
    return { pronunciation: clampSpeakingBand(spec, parsed.pronunciation), notes: parsed.notes };
  });
}

// Parts that are a single ~1-minute long turn (one big answer) rather than
// several short interview/discussion answers — used to size the completeness
// word floor.
const LONG_TURN_SPEAKING = new Set<SpeakingExercise["type"]>([
  "speaking_part2",
  "ielts_speaking_part2",
  "dele_speaking_monologo",
  "dele_speaking_photo",
  "delf_speaking_monologue",
  "goethe_speaking_monolog",
  "toefl_speaking_independent",
  "toefl_speaking_integrated",
]);

function wordCount(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

// Task-completion signal for grading. A live session can end early (the user hits
// "End conversation") or produce near-empty answers (STT can return ""), yet the
// transcript grader only judges the QUALITY of what was said. We measure how much
// of the expected task the candidate actually produced and (a) tell the grader to
// weigh completion into every band and (b) impose a hard band ceiling so a thin or
// abandoned performance cannot be scored high even if the grader is lenient.
interface Completeness {
  note: string;
  capBand: number | null; // per-criterion ceiling in the spec's scale; null = no cap
}

function assessCompleteness(
  spec: SpeakingRubricSpec,
  exercise: SpeakingExercise,
  transcript: Array<{ role: "examiner" | "candidate" | "peer"; text: string }>,
): Completeness {
  const expectedTurns = SPEAKING_FRAMES[exercise.type].maxCandidateTurns;
  const candidate = transcript.filter((t) => t.role === "candidate");
  const words = candidate.reduce((n, t) => n + wordCount(t.text), 0);
  // Rough word floor for a "complete" performance: a long turn is one ~1-min
  // answer; interview/discussion parts are several short answers.
  const expectedWords = LONG_TURN_SPEAKING.has(exercise.type) ? 100 : expectedTurns * 15;
  const ratio = expectedWords > 0 ? Math.min(1, words / expectedWords) : 1;

  let capBand: number | null = null;
  if (words === 0) {
    capBand = 0; // no assessable language at all
  } else if (ratio < 0.8) {
    // Ceiling grows with how much of the task was produced: a barely-started
    // session caps near the bottom, a mostly-complete one caps just below the top.
    capBand = (0.35 + 0.65 * ratio) * spec.scaleMax;
  }

  const note =
    words === 0
      ? "The candidate produced no assessable spoken language: award the lowest band on every scale."
      : `Task completion: the candidate gave ${candidate.length} of about ${expectedTurns} expected responses (${words} words spoken in total). Weigh completion into every scale — an incomplete, abandoned, or very short performance CANNOT receive high bands, however good the individual sentences are.`;

  return { note, capBand };
}

/**
 * Grade a completed speaking session. Transcript criteria must succeed;
 * pronunciation is best-effort (audio formats / model availability vary) — on
 * failure the band is marked unavailable and excluded from the total.
 */
export async function gradeSpeaking(input: {
  exam: Exam;
  exercise: SpeakingExercise;
  transcript: Array<{ role: "examiner" | "candidate" | "peer"; text: string }>;
  audioClips: AudioClip[];
}): Promise<SpeakingFeedback> {
  const spec = speakingRubricSpec(input.exam);
  const audioCrit = speakingAudioCriterion(spec);
  const completeness = assessCompleteness(spec, input.exercise, input.transcript);

  // Run both passes concurrently — they are independent, so grading takes
  // max(transcript, pronunciation). The transcript pass must succeed; the audio
  // pronunciation pass is best-effort and degrades. Exams with NO pronunciation
  // criterion (DELE folds pronunciation into Corrección/Fluidez) skip it entirely.
  const pronunciationPass = audioCrit
    ? gradePronunciation(spec, input.exam, input.audioClips)
        .then((p) => ({ available: true, pronunciation: p.pronunciation, notes: p.notes }))
        .catch((error) => {
          console.error("gradeSpeaking pronunciation pass failed (excluded from total):", error);
          return {
            available: false,
            pronunciation: 0,
            notes: ["Pronunciation could not be assessed automatically for this attempt."],
          };
        })
    : Promise.resolve({ available: false, pronunciation: 0, notes: [] as string[] });

  // Phase 4: Azure per-word assessment on the longest clip. Best-effort and
  // additive — null on the documented webm/opus rejection, in which case the
  // heatmap/fluency simply don't render and the Gemini band above stands.
  const azurePass = (async () => {
    const clip = input.audioClips.reduce<(typeof input.audioClips)[number] | null>(
      (best, c) => (!best || c.base64.length > best.base64.length ? c : best),
      null,
    );
    if (!clip) return null;
    const mimeType = clip.format === "mp3" ? "audio/mpeg" : "audio/webm";
    // Assess against the exam's voice locale (es-ES for DELE, en-US for TOEFL);
    // exams whose locale is en-GB pass undefined → the env/en-GB default, so
    // Cambridge/IELTS are unchanged (R1).
    return assessPronunciation({
      audio: Buffer.from(clip.base64, "base64"),
      mimeType,
      language: examVoiceLocale(input.exam) !== "en-GB" ? examVoiceLocale(input.exam) : undefined,
    });
  })().catch(() => null);

  const [t, p, azure] = await Promise.all([
    gradeTranscript(spec, input.exam, input.exercise, input.transcript, completeness.note),
    pronunciationPass,
    azurePass,
  ]);

  let pronunciation = p.pronunciation;
  let pronunciationNotes = p.notes;
  // With no audio criterion (DELE) there is nothing to be "unavailable" — don't warn.
  let pronunciationAvailable = audioCrit ? p.available : true;

  const pronunciationDetail = azure
    ? azure.words
        .filter((w) => w.word)
        .map((w) => ({ word: w.word, accuracy: Math.round(w.accuracy), errorType: w.errorType }))
    : [];
  const fluency = azure ? computeFluency(azure.words) : null;

  // If the Gemini band failed but Azure succeeded, fill the band from PronScore
  // (0-100 → 0-scaleMax) so the attempt is still graded with all criteria.
  if (audioCrit && !p.available && azure) {
    pronunciation = clampSpeakingBand(spec, (azure.pron / 100) * spec.scaleMax);
    pronunciationAvailable = true;
    pronunciationNotes = ["Pronunciation scored from per-word assessment."];
  }

  const finalBands: Record<string, number> = { ...t.bands };
  if (audioCrit) {
    finalBands[audioCrit.id] = clampSpeakingBand(spec, pronunciation);
  }
  // Hard cap: a thin/abandoned session can't score high even if the grader was
  // lenient. Applies to every criterion (an incomplete sample can't demonstrate
  // range in pronunciation either).
  if (completeness.capBand !== null) {
    const ceiling = clampSpeakingBand(spec, completeness.capBand);
    for (const key of Object.keys(finalBands)) {
      finalBands[key] = Math.min(finalBands[key], ceiling);
    }
  }

  return {
    bands: finalBands,
    notes: audioCrit ? { ...t.notes, [audioCrit.id]: pronunciationNotes } : t.notes,
    overall: t.overall,
    turnFeedback: t.turnFeedback,
    pronunciationDetail,
    fluency,
    pronunciationAvailable,
    accepted: true,
  };
}
