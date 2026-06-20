"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { chatCompletion } from "@/lib/gemini/client";
import { exerciseSchema, type SpeakingExercise } from "@/lib/exercises/types";
import { SPEAKING_FRAMES } from "@/lib/speaking/persona";
import { transcribeSpeech } from "@/lib/azure/stt";
import { getOrCreateExaminerAudioUrl } from "@/lib/speaking/mediaCache";
import {
  gradeSpeaking,
  speakingMaxBand,
  speakingTotalBand,
  type AudioClip,
} from "@/lib/speaking/grade";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";
import { safeActionError } from "@/lib/errors";

const RECORDINGS_BUCKET = "speaking-recordings";
// Decoded-audio ceiling (must stay under the server-action body limit set in
// next.config.js). A ~1-min opus answer is well under this.
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

function examinerVoiceId(): string {
  const configured = (process.env.AZURE_VOICE_NARRATOR ?? "").split(",")[0]?.trim();
  return configured || "en-GB-SoniaNeural"; // en-GB narrator default
}

const turnSchema = z.object({
  exercise: z.unknown(),
  attemptId: z.string().min(8).max(64),
  history: z
    .array(z.object({ role: z.enum(["examiner", "candidate"]), text: z.string() }))
    .max(40),
  audioBase64: z.string().min(1),
  mimeType: z.string().default("audio/webm"),
});

export interface SpeakingTurnResult {
  ok: true;
  candidateTranscript: string;
  examinerText: string;
  examinerAudioUrl: string; // "" when TTS failed → client shows text
  audioPath: string;
  done: boolean;
}
type SpeakingTurnError = { ok: false; reason: string };

function isSpeaking(ex: unknown): ex is SpeakingExercise {
  const parsed = exerciseSchema.safeParse(ex);
  return (
    parsed.success &&
    (parsed.data.type === "speaking_part1" || parsed.data.type === "speaking_part2")
  );
}

function buildExaminerPrompt(
  exercise: SpeakingExercise,
  history: Array<{ role: "examiner" | "candidate"; text: string }>,
  candidateTranscript: string,
): string {
  const frame = SPEAKING_FRAMES[exercise.type];
  const transcript = [...history, { role: "candidate" as const, text: candidateTranscript }]
    .map((t) => `${t.role === "examiner" ? "Examiner" : "Candidate"}: ${t.text}`)
    .join("\n");

  const seedContext =
    exercise.type === "speaking_part1"
      ? `Examiner persona: ${exercise.examinerPersona}\nInterview themes you may use: ${exercise.questionThemes.join(", ")}`
      : `Long-turn instruction already given: ${exercise.longTurnInstruction}\nAfter the candidate's long turn, ask this follow-up (you may rephrase naturally): ${exercise.followUpQuestion}`;

  return [
    frame.examinerFrame,
    "",
    seedContext,
    "",
    "Conversation so far:",
    transcript,
    "",
    "Produce ONLY the examiner's next spoken turn as plain text (one or two sentences). " +
      "Do not include a speaker label, stage directions, quotation marks, or any commentary — " +
      "just what the examiner says aloud next.",
  ].join("\n");
}

/**
 * One turn of the live speaking loop: store the candidate's recorded answer
 * (private, per-user), transcribe it, generate the examiner's reacting turn,
 * synthesize it, and report whether the part is complete.
 */
export async function speakingTurnAction(input: unknown): Promise<SpeakingTurnResult | SpeakingTurnError> {
  const parsed = turnSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid_input" };
  if (!isSpeaking(parsed.data.exercise)) return { ok: false, reason: "not_speaking" };

  const exercise = exerciseSchema.parse(parsed.data.exercise) as SpeakingExercise;
  const { attemptId, history, audioBase64, mimeType } = parsed.data;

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
  const audioPath = `${user.id}/${attemptId}/${candidateTurnsSoFar}.webm`;

  try {
    // 1) Persist the candidate audio (private bucket; service role).
    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage
      .from(RECORDINGS_BUCKET)
      .upload(audioPath, audio, { contentType: mimeType, upsert: true });
    if (uploadError) {
      console.error("speakingTurnAction recording upload failed:", uploadError);
      return { ok: false, reason: "upload_error" };
    }

    // 2) Transcribe. STT failure (including an unsupported audio format — KTD4)
    //    degrades to an empty transcript so the examiner loop still advances.
    let candidateTranscript = "";
    try {
      candidateTranscript = await transcribeSpeech({ audio, mimeType });
    } catch (sttError) {
      console.error("speakingTurnAction STT failed (continuing without transcript):", sttError);
    }

    // 3) Next examiner turn — deterministic closing when the part is over,
    //    otherwise a short reacting turn from the model.
    const examinerText = done
      ? "Thank you. That brings us to the end of this part."
      : (
          await chatCompletion({
            prompt: buildExaminerPrompt(exercise, history, candidateTranscript),
            temperature: 0.7,
            maxTokens: 200,
          })
        ).trim();

    // 4) Synthesize the examiner turn (degrade to text on TTS failure).
    let examinerAudioUrl = "";
    try {
      examinerAudioUrl = await getOrCreateExaminerAudioUrl({
        text: examinerText,
        voiceId: examinerVoiceId(),
        modelId: "azure-neural",
      });
    } catch (ttsError) {
      console.error("speakingTurnAction examiner TTS failed:", ttsError);
    }

    return { ok: true, candidateTranscript, examinerText, examinerAudioUrl, audioPath, done };
  } catch (error) {
    console.error("speakingTurnAction failed:", error);
    return { ok: false, reason: "turn_error" };
  }
}

// ── Opening turn ───────────────────────────────────────────────────────────────

const openingSchema = z.object({ exercise: z.unknown() });

/**
 * The examiner's first spoken turn (no candidate answer precedes it): the Part 1
 * opening question or the Part 2 long-turn instruction. Returns its text + cached
 * audio URL so the component can play it when the candidate clicks Start.
 */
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

  const text =
    exercise.type === "speaking_part1" ? exercise.openingQuestion : exercise.longTurnInstruction;
  let audioUrl = "";
  try {
    audioUrl = await getOrCreateExaminerAudioUrl({
      text,
      voiceId: examinerVoiceId(),
      modelId: "azure-neural",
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
    .array(z.object({ role: z.enum(["examiner", "candidate"]), text: z.string() }))
    .min(1)
    .max(40),
  audioPaths: z.array(z.string()).max(10),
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
      audioClips.push({ base64, format: path.endsWith(".webm") ? "webm" : "mp3" });
    }

    const feedback = await gradeSpeaking({
      exam: exercise.exam,
      exercise,
      transcript,
      audioClips,
    });
    const total = speakingTotalBand(feedback);
    const max = speakingMaxBand(feedback);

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
        score: total,
        max_score: max,
      })
      .select("id")
      .single();

    if (error) {
      return { error: safeActionError(error, "Could not save the speaking attempt. Try again.") };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/speaking");
    revalidatePath(`/dashboard/speaking/${row.id as string}`);

    return { id: row.id as string, total, max };
  } catch (error) {
    return { error: safeActionError(error, "Speaking grading failed. Try again.") };
  }
}
