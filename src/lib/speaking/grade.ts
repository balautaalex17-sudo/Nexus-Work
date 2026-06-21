import "server-only";

import { z } from "zod";
import { chatJson } from "@/lib/gemini/client";
import type { Exam, SpeakingExercise } from "@/lib/exercises/types";
import { assessPronunciation } from "@/lib/azure/pronunciation";
import { computeFluency } from "@/lib/speaking/fluency";

// Cambridge Speaking is assessed on four analytical scales. We grade three from
// the transcript and Pronunciation from the candidate's recorded audio. Each
// band is 0-5 (Cambridge uses 0-5 analytical bands).
const band = z.number().int().min(0).max(5);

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

export const speakingFeedbackSchema = z.object({
  grammarVocabulary: band,
  discourseManagement: band,
  pronunciation: band,
  interactiveCommunication: band,
  overall: z.string(),
  notes: z.object({
    grammarVocabulary: z.array(z.string()).default([]),
    discourseManagement: z.array(z.string()).default([]),
    pronunciation: z.array(z.string()).default([]),
    interactiveCommunication: z.array(z.string()).default([]),
  }),
  // Per-candidate-turn annotations for the transcript view.
  turnFeedback: z.array(turnFeedbackShape).default([]),
  // Per-word pronunciation heatmap + fluency, from Azure assessment (Phase 4).
  // Empty/null when assessment was unavailable (degraded) — additive, so the
  // band-based grading is unchanged.
  pronunciationDetail: z.array(pronWordShape).default([]),
  fluency: fluencyShape.nullable().default(null),
  // False when the audio-based pronunciation pass was unavailable; the band is
  // then excluded from the total (graded out of 15 instead of 20).
  pronunciationAvailable: z.boolean().default(true),
  accepted: z.boolean().default(true),
});

export type SpeakingFeedback = z.infer<typeof speakingFeedbackSchema>;

const GRADE_TIMEOUT_MS = Number(process.env.AI_SPEAKING_TIMEOUT_MS ?? "60000");
const PRONUNCIATION_MODEL = process.env.SPEAKING_PRONUNCIATION_MODEL ?? "google/gemini-3.5-flash";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function gradeSignal() {
  const ms = Number.isFinite(GRADE_TIMEOUT_MS) ? GRADE_TIMEOUT_MS : 60000;
  return AbortSignal.timeout(ms);
}

export function speakingMaxBand(feedback: { pronunciationAvailable: boolean }): number {
  return feedback.pronunciationAvailable ? 20 : 15;
}

export function speakingTotalBand(feedback: SpeakingFeedback): number {
  const base =
    feedback.grammarVocabulary + feedback.discourseManagement + feedback.interactiveCommunication;
  return feedback.pronunciationAvailable ? base + feedback.pronunciation : base;
}

export interface AudioClip {
  base64: string;
  // Container the recording was made in (browser MediaRecorder default: webm).
  format: string;
}

const transcriptShape = z.object({
  grammarVocabulary: band,
  discourseManagement: band,
  interactiveCommunication: band,
  overall: z.string(),
  notes: z.object({
    grammarVocabulary: z.array(z.string()).default([]),
    discourseManagement: z.array(z.string()).default([]),
    interactiveCommunication: z.array(z.string()).default([]),
  }),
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
  }
}

function transcriptLabel(role: "examiner" | "candidate" | "peer"): string {
  if (role === "examiner") return "Examiner";
  if (role === "peer") return "Other candidate";
  return "Candidate";
}

async function gradeTranscript(
  exam: Exam,
  exercise: SpeakingExercise,
  transcript: Array<{ role: "examiner" | "candidate" | "peer"; text: string }>,
) {
  const convo = transcript.map((t) => `${transcriptLabel(t.role)}: ${t.text}`).join("\n");

  const prompt = [
    `You are a certified Cambridge ${exam} Speaking examiner grading ${partLabel(exercise)}.`,
    "Assess ONLY the Candidate's spoken contributions in the transcript below. The Examiner and Other candidate lines are context only — never score them.",
    "Use the official analytical scales, each 0-5:",
    "- grammarVocabulary: range and accuracy of grammar and vocabulary for the level.",
    "- discourseManagement: coherence, extent, and relevance of the candidate's contributions.",
    "- interactiveCommunication: initiating, responding, and keeping the interaction going.",
    "Give 1-3 short, specific notes per scale (cite candidate wording). Be fair to the level; do not over-penalise transcription artefacts.",
    "Also provide turnFeedback: for EACH of the Candidate's turns, in order, one short annotation (max 25 words) naming the main grammar/vocabulary or fluency point (a strength or a fix). Put a few quoted words of that turn in candidateText. Skip examiner and other-candidate turns.",
    "",
    "Transcript:",
    convo,
    "",
    'Return ONLY JSON: {"grammarVocabulary":0-5,"discourseManagement":0-5,"interactiveCommunication":0-5,"overall":"one-paragraph summary","notes":{"grammarVocabulary":[],"discourseManagement":[],"interactiveCommunication":[]},"turnFeedback":[{"candidateText":"...","note":"..."}]}',
  ].join("\n");

  const raw = await chatJson<unknown>({ prompt, temperature: 0.2, maxTokens: 1200, signal: gradeSignal() });
  return transcriptShape.parse(raw);
}

function stripFence(text: string): string {
  const t = text.trim();
  return t.startsWith("```") ? t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim() : t;
}

const pronunciationShape = z.object({
  pronunciation: band,
  notes: z.array(z.string()).default([]),
});

async function gradePronunciation(exam: Exam, clips: AudioClip[]): Promise<z.infer<typeof pronunciationShape>> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured.");
  if (clips.length === 0) throw new Error("No audio clips to assess.");

  const content: Array<Record<string, unknown>> = [
    {
      type: "text",
      text: [
        `You are a Cambridge ${exam} Speaking examiner. Listen to the candidate audio and rate ONLY Pronunciation on the 0-5 Cambridge scale (individual sounds, word + sentence stress, intonation, intelligibility).`,
        "Be fair to the level. Give 1-3 short specific notes.",
        'Return ONLY JSON: {"pronunciation":0-5,"notes":["..."]}',
      ].join("\n"),
    },
    ...clips.map((clip) => ({
      type: "input_audio",
      input_audio: { data: clip.base64, format: clip.format },
    })),
  ];

  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-Title": "Nexus Work",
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
  return pronunciationShape.parse(JSON.parse(stripFence(text)));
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
  // Run both passes concurrently — they are independent, so grading takes
  // max(transcript, pronunciation) instead of their sum. The transcript pass
  // must succeed (its rejection fails grading); the audio pronunciation pass is
  // best-effort (formats / model availability vary) and degrades to /15.
  const pronunciationPass = gradePronunciation(input.exam, input.audioClips)
    .then((p) => ({ available: true, pronunciation: p.pronunciation, notes: p.notes }))
    .catch((error) => {
      console.error("gradeSpeaking pronunciation pass failed (graded out of 15):", error);
      return {
        available: false,
        pronunciation: 0,
        notes: ["Pronunciation could not be assessed automatically for this attempt."],
      };
    });

  // Phase 4: Azure per-word assessment on the longest clip. Best-effort and
  // additive — null on the documented webm/opus rejection, in which case the
  // heatmap/fluency simply don't render and the Gemini band above stands.
  const azurePass = (async () => {
    // Assess the LONGEST clip (most speech) rather than positionally the last,
    // so the heatmap/fluency reflect a substantive answer, not a short closer.
    const clip = input.audioClips.reduce<(typeof input.audioClips)[number] | null>(
      (best, c) => (!best || c.base64.length > best.base64.length ? c : best),
      null,
    );
    if (!clip) return null;
    const mimeType = clip.format === "mp3" ? "audio/mpeg" : "audio/webm";
    return assessPronunciation({ audio: Buffer.from(clip.base64, "base64"), mimeType });
  })().catch(() => null);

  const [t, p, azure] = await Promise.all([
    gradeTranscript(input.exam, input.exercise, input.transcript),
    pronunciationPass,
    azurePass,
  ]);

  let pronunciation = p.pronunciation;
  let pronunciationNotes = p.notes;
  let pronunciationAvailable = p.available;

  const pronunciationDetail = azure
    ? azure.words
        .filter((w) => w.word)
        .map((w) => ({ word: w.word, accuracy: Math.round(w.accuracy), errorType: w.errorType }))
    : [];
  const fluency = azure ? computeFluency(azure.words) : null;

  // If the Gemini band failed but Azure succeeded, fill the band from PronScore
  // (0-100 → 0-5) so the attempt is still graded out of 20.
  if (!pronunciationAvailable && azure) {
    pronunciation = Math.max(0, Math.min(5, Math.round(azure.pron / 20)));
    pronunciationAvailable = true;
    pronunciationNotes = ["Pronunciation scored from per-word assessment."];
  }

  return {
    grammarVocabulary: t.grammarVocabulary,
    discourseManagement: t.discourseManagement,
    pronunciation,
    interactiveCommunication: t.interactiveCommunication,
    overall: t.overall,
    notes: {
      grammarVocabulary: t.notes.grammarVocabulary,
      discourseManagement: t.notes.discourseManagement,
      pronunciation: pronunciationNotes,
      interactiveCommunication: t.notes.interactiveCommunication,
    },
    turnFeedback: t.turnFeedback,
    pronunciationDetail,
    fluency,
    pronunciationAvailable,
    accepted: true,
  };
}
