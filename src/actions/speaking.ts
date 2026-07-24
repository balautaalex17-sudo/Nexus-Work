"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { chatCompletion, generationModelFor } from "@/lib/gemini/client";
import { exerciseSchema, type SpeakingExercise } from "@/lib/exercises/types";
import { isSpeakingSlug } from "@/lib/exams/slugs";
import { SPEAKING_FRAMES } from "@/lib/speaking/persona";
import { transcribeSpeech } from "@/lib/speech/stt";
import { getOrCreateExaminerAudioUrl } from "@/lib/speaking/mediaCache";
import { assessScriptedUtterance } from "@/lib/speaking/assessment";
import {
  gradeSpeaking,
  speakingMaxBand,
  speakingTotalBand,
  type AudioClip,
} from "@/lib/speaking/grade";
import { speakingRubricSpec } from "@/lib/exercises/speakingRubric";
import { examVoiceLocale } from "@/lib/exams/registry";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";
import { safeActionError } from "@/lib/errors";
import {
  SPEECH_CONTENT_TYPES,
  listeningVoicePool,
  voiceForContent,
  type SpeechContentType,
} from "@/lib/speech/profiles";

const RECORDINGS_BUCKET = "speaking-recordings";
// Decoded-audio ceiling (must stay under the server-action body limit set in
// next.config.js). A ~1-min opus answer is well under this.
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

function examinerVoiceId(locale = "en-GB"): string {
  return voiceForContent(locale, "speaking_prompt", "female");
}

// A distinct voice for the simulated Part 3 peer so the candidate can tell it apart
// from the examiner. Locale-aware (es-ES for DELE); defaults in code (no required
// new env var).
function peerVoiceId(locale = "en-GB"): string {
  return listeningVoicePool(locale, "male")[0];
}

// Conversation roles: examiner, the human candidate, and (Part 3 only) a
// simulated peer candidate the human discusses with.
type SpeakerRole = "examiner" | "candidate" | "peer";
type Turn = { role: SpeakerRole; text: string };

const CLOSE_TEXT = "Thank you. That brings us to the end of this part.";

function speakerLabel(role: SpeakerRole): string {
  if (role === "examiner") return "Examiner";
  if (role === "peer") return "Other candidate";
  return "Candidate";
}

const turnSchema = z.object({
  exercise: z.unknown(),
  attemptId: z.string().min(8).max(64),
  history: z
    .array(z.object({ role: z.enum(["examiner", "candidate", "peer"]), text: z.string() }))
    .max(40),
  audioBase64: z.string().min(1),
  // Allowlist the media type — it flows into the stored object's Content-Type
  // (matches assessSchema below; defense-in-depth for the private bucket).
  // Parameters like ";codecs=opus" are allowed (Chrome's MediaRecorder reports
  // "audio/webm;codecs=opus", which a bare "audio/xxx" regex would reject).
  mimeType: z
    .string()
    .regex(/^audio\/[a-z0-9.+-]+(?:\s*;\s*[a-z0-9.+-]+=[a-z0-9.+-]+)*$/i)
    .default("audio/webm"),
  durationMs: z.number().int().min(0).max(300_000),
  speechDurationMs: z.number().int().min(0).max(300_000).optional(),
  endReason: z.enum(["silence", "manual", "max"]).default("manual"),
});

export interface SpeakingTurnResult {
  ok: true;
  candidateTranscript: string;
  // Who speaks the returned turn (examiner, or the Part 3 peer candidate).
  speaker: "examiner" | "peer";
  examinerText: string;
  examinerAudioUrl: string; // "" when TTS failed → client shows text
  audioPath: string;
  transcriptNeedsReview: boolean;
  done: boolean;
}
type SpeakingTurnError = { ok: false; reason: string };

function isSpeaking(ex: unknown): ex is SpeakingExercise {
  const parsed = exerciseSchema.safeParse(ex);
  return parsed.success && isSpeakingSlug(parsed.data.type);
}

function recordingExtension(mimeType: string): string {
  const normalized = mimeType.toLowerCase();
  if (normalized.includes("mp4") || normalized.includes("aac")) return "m4a";
  if (normalized.includes("mpeg") || normalized.includes("mp3")) return "mp3";
  if (normalized.includes("ogg")) return "ogg";
  if (normalized.includes("wav")) return "wav";
  return "webm";
}

function transcriptionContext(exercise: SpeakingExercise, history: Turn[]): string {
  const source = exercise as unknown as Record<string, unknown>;
  const values: string[] = [
    exercise.exam,
    exercise.title,
    exercise.topic,
    typeof source.openingQuestion === "string" ? source.openingQuestion : "",
    typeof source.centralQuestion === "string" ? source.centralQuestion : "",
    typeof source.longTurnInstruction === "string" ? source.longTurnInstruction : "",
    typeof source.topicCard === "string" ? source.topicCard : "",
    typeof source.prompt === "string" ? source.prompt : "",
  ];

  for (const key of ["prompts", "bulletPrompts", "questionThemes"] as const) {
    const candidate = source[key];
    if (Array.isArray(candidate)) {
      values.push(...candidate.filter((item): item is string => typeof item === "string"));
    }
  }

  const latestPrompt = [...history]
    .reverse()
    .find((turn) => turn.role !== "candidate")?.text;
  if (latestPrompt) values.push(latestPrompt);

  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].join(". ").slice(0, 600);
}

function buildSpeakerPrompt(
  role: "examiner" | "peer",
  exercise: SpeakingExercise,
  history: Turn[],
  candidateTranscript: string,
): string {
  const frame = SPEAKING_FRAMES[exercise.type];
  const transcript = [...history, { role: "candidate" as const, text: candidateTranscript }]
    .map((t) => `${speakerLabel(t.role)}: ${t.text}`)
    .join("\n");

  let roleFrame = frame.examinerFrame;
  let seedContext = "";
  if (role === "peer" && exercise.type === "speaking_part3") {
    roleFrame = frame.peerFrame ?? frame.examinerFrame;
    seedContext =
      `Your persona: ${exercise.peerPersona}\n` +
      `Central question: ${exercise.centralQuestion}\n` +
      `The five prompts you can discuss: ${exercise.prompts.join("; ")}`;
  } else if (exercise.type === "speaking_part1") {
    seedContext = `Examiner persona: ${exercise.examinerPersona}\nInterview themes you may use: ${exercise.questionThemes.join(", ")}`;
  } else if (exercise.type === "speaking_part2") {
    seedContext = `Long-turn instruction already given: ${exercise.longTurnInstruction}\nAfter the candidate's long turn, ask this follow-up (you may rephrase naturally): ${exercise.followUpQuestion}`;
  } else if (exercise.type === "speaking_part4") {
    seedContext = `Examiner persona: ${exercise.examinerPersona}\nDiscussion themes you may use: ${exercise.questionThemes.join(", ")}`;
  } else if (exercise.type === "ielts_speaking_part1") {
    seedContext = `Examiner persona: ${exercise.examinerPersona}\nEveryday topics you may use: ${exercise.questionThemes.join(", ")}`;
  } else if (exercise.type === "ielts_speaking_part2") {
    seedContext = `Cue card already given: ${exercise.topicCard}\nAfter the candidate's long turn, ask this rounding-off question (you may rephrase naturally): ${exercise.roundOffQuestion}`;
  } else if (exercise.type === "ielts_speaking_part3") {
    seedContext = `Examiner persona: ${exercise.examinerPersona}\nDiscussion themes you may use: ${exercise.questionThemes.join(", ")}`;
  } else if (exercise.type === "dele_speaking_monologo") {
    seedContext = `Cue card (in Spanish) already given: ${exercise.topicCard}\nAfter the candidate's long turn, ask this rounding-off question (you may rephrase naturally, in Spanish): ${exercise.roundOffQuestion}`;
  } else if (exercise.type === "dele_speaking_photo") {
    seedContext = `Photo-description instruction already given (in Spanish): ${exercise.longTurnInstruction}\nAfter the candidate describes the photo, ask this follow-up (you may rephrase naturally, in Spanish): ${exercise.followUpQuestion}`;
  } else if (exercise.type === "delf_speaking_monologue") {
    seedContext = `Topic card (in French) already given: ${exercise.topicCard}\nAfter the candidate's long turn, ask this rounding-off question (you may rephrase naturally, in French): ${exercise.roundOffQuestion}`;
  } else if (exercise.type === "delf_speaking_interaction") {
    seedContext = `Examiner persona: ${exercise.examinerPersona}\nDiscussion themes you may use (ask in French): ${exercise.questionThemes.join(", ")}`;
  } else if (exercise.type === "goethe_speaking_monolog") {
    seedContext = `Topic card (in German) already given: ${exercise.topicCard}\nAfter the candidate's long turn, ask this rounding-off question (you may rephrase naturally, in German): ${exercise.roundOffQuestion}`;
  } else if (exercise.type === "goethe_speaking_interaction") {
    seedContext = `Examiner persona: ${exercise.examinerPersona}\nDiscussion themes you may use (ask in German): ${exercise.questionThemes.join(", ")}`;
  }

  const who = role === "peer" ? "the other candidate" : "the examiner";
  return [
    roleFrame,
    "",
    seedContext,
    "",
    "Conversation so far:",
    transcript,
    "",
    `Produce ONLY ${who}'s next spoken turn as plain text (one or two sentences). ` +
      "Do not include a speaker label, stage directions, quotation marks, or any commentary — " +
      `just what ${who} says aloud next.`,
  ].join("\n");
}

// Decide who speaks the next turn and what they say. Part 3 alternates the
// candidate with a peer during the collaborative phase, then the examiner asks
// for the decision; all other parts are examiner-led.
async function planTurn(
  exercise: SpeakingExercise,
  history: Turn[],
  candidateTranscript: string,
  candidateTurnsSoFar: number,
  done: boolean,
): Promise<{ speaker: "examiner" | "peer"; text: string }> {
  if (exercise.type === "speaking_part3") {
    if (done) return { speaker: "examiner", text: CLOSE_TEXT };
    const collab = SPEAKING_FRAMES.speaking_part3.collaborativeTurns ?? 3;
    // Once the collaborative budget is reached the examiner asks the (verbatim)
    // decision question — no model call. Before that, the peer responds.
    if (candidateTurnsSoFar >= collab) {
      return { speaker: "examiner", text: exercise.decisionQuestion };
    }
    const text = (
      await chatCompletion({
        model: generationModelFor(0),
        prompt: buildSpeakerPrompt("peer", exercise, history, candidateTranscript),
        temperature: 0.8,
        maxTokens: 200,
      })
    ).trim();
    return { speaker: "peer", text };
  }

  // IELTS Part 2 / DELE monólogo (cue-card long turn): deterministic pacing —
  // after the single uninterrupted long turn the examiner asks the verbatim
  // rounding-off question (no model call), then closes. Distinct from a photo turn.
  if (
    exercise.type === "ielts_speaking_part2" ||
    exercise.type === "dele_speaking_monologo" ||
    exercise.type === "delf_speaking_monologue" ||
    exercise.type === "goethe_speaking_monolog"
  ) {
    if (done) return { speaker: "examiner", text: CLOSE_TEXT };
    return { speaker: "examiner", text: exercise.roundOffQuestion };
  }

  // Examiner-led parts (Cambridge 1/2/4; IELTS 1/3).
  if (done) return { speaker: "examiner", text: CLOSE_TEXT };
  const text = (
    await chatCompletion({
      model: generationModelFor(0),
      prompt: buildSpeakerPrompt("examiner", exercise, history, candidateTranscript),
      temperature: 0.7,
      maxTokens: 200,
    })
  ).trim();
  return { speaker: "examiner", text };
}

/**
 * One turn of the live speaking loop: store the candidate's recorded answer
 * (private, per-user), transcribe it, generate the examiner's reacting turn,
 * synthesize it, and report whether the part is complete.
 */
export async function speakingTurnAction(input: unknown): Promise<SpeakingTurnResult | SpeakingTurnError> {
  const parsed = turnSchema.safeParse(input);
  if (!parsed.success) {
    console.error("speakingTurnAction invalid input:", parsed.error.flatten().fieldErrors);
    return { ok: false, reason: "invalid_input" };
  }
  if (!isSpeaking(parsed.data.exercise)) return { ok: false, reason: "not_speaking" };

  const exercise = exerciseSchema.parse(parsed.data.exercise) as SpeakingExercise;
  const {
    attemptId,
    history,
    audioBase64,
    mimeType,
    durationMs,
    speechDurationMs,
    endReason,
  } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: "unauthorized" };

  const quota = await consumeAiQuota();
  if (!quota.allowed) return { ok: false, reason: quotaErrorMessage(quota) };

  const audio = Buffer.from(audioBase64, "base64");
  if (audio.byteLength === 0) return { ok: false, reason: "empty_audio" };
  if (audio.byteLength > MAX_AUDIO_BYTES) return { ok: false, reason: "audio_too_large" };

  const candidateTurnsSoFar = history.filter((t) => t.role === "candidate").length + 1;
  const frame = SPEAKING_FRAMES[exercise.type];
  const done = candidateTurnsSoFar >= frame.maxCandidateTurns;
  const audioPath =
    `${user.id}/${attemptId}/${candidateTurnsSoFar}.${recordingExtension(mimeType)}`;

  try {
    // 1) Preserve the exact recording before any provider call. A transcription
    //    retry can then reuse the same answer instead of asking the learner to
    //    repeat it, and Safari's M4A container keeps its real extension.
    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage
      .from(RECORDINGS_BUCKET)
      .upload(audioPath, audio, { contentType: mimeType, upsert: true });
    if (uploadError) {
      console.error("speakingTurnAction recording upload failed:", uploadError);
      return { ok: false, reason: "upload_error" };
    }

    // 2) Transcribe with the task locale and a bounded vocabulary hint.
    let transcription;
    try {
      const voiceLocale = examVoiceLocale(exercise.exam);
      transcription = await transcribeSpeech({
        audio,
        mimeType,
        language: voiceLocale,
        durationMs,
        speechDurationMs,
        context: transcriptionContext(exercise, history),
      });
    } catch (sttError) {
      console.error("speakingTurnAction STT failed:", sttError);
      return { ok: false, reason: "transcription_error" };
    }
    const candidateTranscript = transcription.text;
    if (!candidateTranscript.trim()) {
      return { ok: false, reason: "no_speech" };
    }
    console.info("Speaking transcription completed", {
      part: exercise.type,
      durationMs,
      speechDurationMs,
      endReason,
      model: transcription.model,
      needsReview: transcription.needsReview,
      agreement: transcription.agreement,
    });

    // 3) Next turn — examiner-led for Parts 1/2/4; for Part 3 the peer responds
    //    during the collaborative phase, then the examiner asks for the decision.
    const { speaker, text: examinerText } = await planTurn(
      exercise,
      history,
      candidateTranscript,
      candidateTurnsSoFar,
      done,
    );

    // 4) Synthesize the turn with the speaker's voice (degrade to text on failure).
    const voiceLocale = examVoiceLocale(exercise.exam);
    let examinerAudioUrl = "";
    try {
      examinerAudioUrl = await getOrCreateExaminerAudioUrl({
        text: examinerText,
        voiceId: speaker === "peer" ? peerVoiceId(voiceLocale) : examinerVoiceId(voiceLocale),
        locale: voiceLocale,
        contentType: speaker === "peer" ? "speaking_peer" : "speaking_prompt",
      });
    } catch (ttsError) {
      console.error("speakingTurnAction TTS failed:", ttsError);
    }

    return {
      ok: true,
      candidateTranscript,
      speaker,
      examinerText,
      examinerAudioUrl,
      audioPath,
      transcriptNeedsReview: transcription.needsReview,
      done,
    };
  } catch (error) {
    console.error("speakingTurnAction failed:", error);
    return { ok: false, reason: "turn_error" };
  }
}

// ── Opening turn ───────────────────────────────────────────────────────────────

const openingSchema = z.object({ exercise: z.unknown() });

/**
 * The examiner's first spoken turn (no candidate answer precedes it): the Part 1/4
 * opening question, the Part 2 long-turn instruction, or the Part 3 collaborative
 * instruction. Returns its text + cached audio URL so the component can play it
 * when the candidate clicks Start.
 */
function openingText(exercise: SpeakingExercise): string {
  switch (exercise.type) {
    case "speaking_part1":
    case "speaking_part4":
      return exercise.openingQuestion;
    case "speaking_part2":
      return `${exercise.longTurnInstruction} You have about a minute for this.`;
    case "speaking_part3":
      return exercise.collaborativeInstruction;
    case "ielts_speaking_part1":
    case "ielts_speaking_part3":
      return exercise.openingQuestion;
    case "ielts_speaking_part2":
      return (
        `${exercise.topicCard} You should say: ${exercise.bulletPrompts.join("; ")}. ` +
        "You will have up to two minutes to talk. You can take a moment to think before you begin."
      );
    case "dele_speaking_monologo":
      return (
        `${exercise.topicCard} Debe hablar de: ${exercise.bulletPrompts.join("; ")}. ` +
        "Dispone de un par de minutos para preparar y exponer el tema. Puede tomarse un momento para pensar antes de empezar."
      );
    case "dele_speaking_photo":
      return `${exercise.longTurnInstruction} Dispone de aproximadamente un minuto.`;
    case "delf_speaking_monologue":
      return (
        `${exercise.topicCard} Vous devez parler de : ${exercise.bulletPrompts.join("; ")}. ` +
        "Vous disposez de quelques minutes pour préparer et présenter le sujet. Vous pouvez prendre un moment pour réfléchir avant de commencer."
      );
    case "delf_speaking_interaction":
      return exercise.openingQuestion;
    case "goethe_speaking_monolog":
      return (
        `${exercise.topicCard} Sie sollen über folgende Punkte sprechen: ${exercise.bulletPrompts.join("; ")}. ` +
        "Sie haben ein paar Minuten Zeit, das Thema vorzubereiten und zu präsentieren. Nehmen Sie sich gern einen Moment zum Nachdenken, bevor Sie beginnen."
      );
    case "goethe_speaking_interaction":
      return exercise.openingQuestion;
    case "toefl_speaking_independent":
      return (
        `${exercise.prompt} ` +
        "You have 15 seconds to prepare and about 45 seconds to speak. You can take a moment to think before you begin."
      );
    case "toefl_speaking_integrated":
      return (
        `${exercise.prompt} ` +
        "Read the passage and listen to the lecture above, then prepare for 30 seconds and speak for about 60 seconds."
      );
  }
}

export async function speakingOpeningAction(
  input: unknown,
): Promise<{ ok: true; text: string; audioUrl: string } | { ok: false; reason: string }> {
  const parsed = openingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid_input" };
  if (!isSpeaking(parsed.data.exercise)) return { ok: false, reason: "not_speaking" };

  const exercise = exerciseSchema.parse(parsed.data.exercise) as SpeakingExercise;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: "unauthorized" };

  const text = openingText(exercise);
  let audioUrl = "";
  try {
    audioUrl = await getOrCreateExaminerAudioUrl({
      text,
      voiceId: examinerVoiceId(examVoiceLocale(exercise.exam)),
      locale: examVoiceLocale(exercise.exam),
      contentType: "speaking_prompt",
    });
  } catch (error) {
    console.error("speakingOpeningAction TTS failed:", error);
  }
  return { ok: true, text, audioUrl };
}

// ── Grading ──────────────────────────────────────────────────────────────────

const gradeSchema = z.object({
  exercise: z.unknown(),
  transcript: z
    .array(z.object({ role: z.enum(["examiner", "candidate", "peer"]), text: z.string() }))
    .min(1)
    .max(40),
  audioPaths: z.array(z.string()).max(10),
  // A Teaching-Mode "talk about this" conversation persists with mode='teaching'
  // so it stays out of every exam analytic (the seam). Defaults to 'exam'.
  mode: z.enum(["exam", "teaching"]).optional(),
});

// How many recorded clips to sample for the pronunciation pass. The last clips
// carry the most speech (Part 2's long turn + follow-up; Part 1's later answers).
const PRONUNCIATION_SAMPLE = 2;

export async function gradeSpeakingAction(
  input: unknown,
): Promise<{ id: string; total: number; max: number } | { error: string }> {
  const parsed = gradeSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid speaking submission." };
  if (!isSpeaking(parsed.data.exercise)) return { error: "Not a speaking exercise." };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const quota = await consumeAiQuota();
    if (!quota.allowed) return { error: quotaErrorMessage(quota) };

    const exercise = exerciseSchema.parse(parsed.data.exercise) as SpeakingExercise;
    const { transcript, audioPaths } = parsed.data;
    const mode = parsed.data.mode ?? "exam";

    // Download the sampled recordings for the pronunciation pass. Only the
    // caller's own paths are accepted (defense-in-depth against forged paths).
    const admin = createAdminClient();
    const sampled = audioPaths
      .filter((p) => p.startsWith(`${user.id}/`))
      .slice(-PRONUNCIATION_SAMPLE);
    const audioClips: AudioClip[] = [];
    for (const path of sampled) {
      const { data, error } = await admin.storage.from(RECORDINGS_BUCKET).download(path);
      if (error || !data) continue;
      const base64 = Buffer.from(await data.arrayBuffer()).toString("base64");
      audioClips.push({ base64, format: path.split(".").at(-1) ?? "webm" });
    }

    const feedback = await gradeSpeaking({
      exam: exercise.exam,
      exercise,
      transcript,
      audioClips,
    });
    const spec = speakingRubricSpec(exercise.exam);
    const total = speakingTotalBand(feedback, spec);
    const max = speakingMaxBand(feedback, spec);

    const { data: row, error } = await supabase
      .from("history")
      .insert({
        user_id: user.id,
        exam: exercise.exam,
        part: exercise.type,
        title: exercise.title,
        topic: exercise.topic,
        exercise,
        user_answers: { transcript, audioPaths },
        speaking_feedback: feedback,
        // score/max_score are integer columns; band exams (IELTS/DELE/DELF/TOEFL)
        // produce half-band totals (e.g. 6.5) that PostgREST rejects with
        // "invalid input syntax for type integer". Round for storage; the exact
        // per-criterion bands live in speaking_feedback.bands and the return value.
        score: Math.round(total),
        max_score: Math.round(max),
        mode,
      })
      .select("id")
      .single();

    if (error) {
      return { error: safeActionError(error, "Could not save the speaking attempt. Try again.") };
    }

    if (mode === "teaching") {
      revalidatePath("/learn");
    } else {
      revalidatePath("/dashboard");
      revalidatePath("/dashboard/speaking");
      revalidatePath(`/dashboard/speaking/${row.id as string}`);
    }

    return { id: row.id as string, total, max };
  } catch (error) {
    return { error: safeActionError(error, "Speaking grading failed. Try again.") };
  }
}

// Phase 4: synthesize a single word/short phrase so the pronunciation heatmap
// can "tap a word to hear the model". Reuses the examiner voice + content-hash
// TTS cache, so repeated taps of the same word are free.
const speakTextSchema = z.object({
  text: z.string().trim().min(1).max(600),
  language: z
    .enum(["en", "es", "fr", "de", "en-GB", "en-US", "es-ES", "fr-FR", "de-DE"])
    .default("en"),
  contentType: z.enum(SPEECH_CONTENT_TYPES).default("sentence"),
});

async function synthesizeText(input: unknown): Promise<{ url: string } | { error: string }> {
  const parsed = speakTextSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid text." };
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const quota = await consumeAiQuota();
    if (!quota.allowed) return { error: quotaErrorMessage(quota) };

    const url = await getOrCreateExaminerAudioUrl({
      text: parsed.data.text,
      locale: parsed.data.language,
      contentType: parsed.data.contentType,
    });
    return { url };
  } catch (error) {
    return { error: safeActionError(error, "Could not synthesize audio. Try again.") };
  }
}

/** Synthesize a single word/short phrase for the pronunciation heatmap. */
export async function speakWordAction(input: {
  word: string;
  language?: string;
}): Promise<{ url: string } | { error: string }> {
  return synthesizeText({
    text: input?.word,
    language: input?.language,
    contentType: "vocabulary",
  });
}

/** Synthesize a model answer for the shadowing loop. */
export async function speakModelAction(input: {
  text: string;
  language?: string;
  contentType?: SpeechContentType;
}): Promise<{ url: string } | { error: string }> {
  return synthesizeText({
    text: input?.text,
    language: input?.language,
    contentType: input?.contentType ?? "shadowing",
  });
}

// Phase 4 (U5/U6): assess one recorded utterance against a reference (a stress
// word or a shadowing model answer). Returns 0-100 scores, or unavailable when
// every configured assessment provider fails, so the UI degrades cleanly.
const assessSchema = z.object({
  referenceText: z.string().trim().min(1).max(600),
  audioBase64: z.string().min(1),
  // Allowlist the media type — it flows into the outbound Content-Type header.
  // Parameters like ";codecs=opus" are allowed (Chrome's MediaRecorder reports
  // "audio/webm;codecs=opus", which a bare "audio/xxx" regex would reject).
  mimeType: z
    .string()
    .regex(/^audio\/[a-z0-9.+-]+(?:\s*;\s*[a-z0-9.+-]+=[a-z0-9.+-]+)*$/i)
    .default("audio/webm"),
});

export type AssessUtteranceResult =
  | { ok: true; accuracy: number; pron: number; fluency: number; completeness: number }
  | { ok: false; reason: "unavailable" | "unauthorized" | "invalid" };

export async function assessUtteranceAction(input: unknown): Promise<AssessUtteranceResult> {
  const parsed = assessSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, reason: "unauthorized" };

    const quota = await consumeAiQuota();
    if (!quota.allowed) return { ok: false, reason: "unavailable" };

    const audio = Buffer.from(parsed.data.audioBase64, "base64");
    if (audio.byteLength === 0 || audio.byteLength > MAX_AUDIO_BYTES) {
      return { ok: false, reason: "invalid" };
    }

    const result = await assessScriptedUtterance({
      audio,
      mimeType: parsed.data.mimeType,
      referenceText: parsed.data.referenceText,
    });
    if (!result) return { ok: false, reason: "unavailable" };

    return {
      ok: true,
      accuracy: Math.round(result.accuracy),
      pron: Math.round(result.pron),
      fluency: Math.round(result.fluency),
      completeness: Math.round(result.completeness),
    };
  } catch {
    // Never throw to the client — a Supabase/network error degrades to
    // "unavailable" so the drill UI recovers instead of hanging on "Scoring…".
    return { ok: false, reason: "unavailable" };
  }
}
