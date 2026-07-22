// Item-bank media pre-bake (Phase C, U6): synthesize audio for a listening-
// bearing pool row AT FILL TIME so the Storage cache (getOrCreateAudioUrl,
// keyed by model|voiceId|text — see audioCache.ts) is already warm by the
// time a learner is served the row. Without this, the FIRST learner served a
// fresh pool row would pay the cold progressive warm (a few seconds to first
// audio, ~10s to the full sequence) a live-generated exercise pays; after
// pre-bake, the client's warm call (ensureListeningAudioAction) is an instant
// cache hit for every server after this one.
//
// Speaking exam photos need NO pre-bake here: generateExamPhotos already
// bakes image URLs into the exercise JSONB at GENERATION time (inside the
// speaking generators, before this module ever sees the exercise), so a
// pooled speaking row is already warm on that axis.
//
// Never throws: a pre-bake failure must not block the row from being
// inserted into the pool — audio degrades gracefully at serve exactly as it
// does today (transcript-only fallback), so shipping a row with cold/failed
// audio is a safe, silent degradation, not a defect.

import "server-only";

import type { Exercise } from "@/lib/exercises/types";
import { isListeningExercise } from "@/lib/listening/audioKeys";
import { collectListeningAudioJobs } from "@/lib/listening/audioJobs";
import { getOrCreateAudioUrl } from "@/lib/listening/audioCache";
import { runWithConcurrency } from "@/lib/concurrency";

const DEFAULT_MAX_CHARS = 6000;
// Measured 2026-07-16 (active/listening-metrics.json): zero 429s across 24
// cold synth calls at concurrency 4-6 on F0; 4 is the conservative default
// (shared key). AZURE_SPEECH_CONCURRENCY overrides, tts.ts retries 429.
const DEFAULT_CONCURRENCY = 4;

function ttsConcurrency(): number {
  const raw = Number(process.env.AZURE_SPEECH_CONCURRENCY ?? DEFAULT_CONCURRENCY);
  return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : DEFAULT_CONCURRENCY;
}

function ttsMaxChars(): number {
  const raw = Number(process.env.SPEECH_TTS_MAX_CHARS ?? DEFAULT_MAX_CHARS);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_MAX_CHARS;
}

/** Same audio-bearing predicate ensureListeningAudioAction (src/actions/listening.ts)
 * uses on the client warm path — kept identical here so a row this module warms is
 * exactly the set of rows the client will later ask to warm. */
function hasAudio(exercise: Exercise): boolean {
  return (
    isListeningExercise(exercise) ||
    (exercise.type === "writing_part1" && !!exercise.integratedSource) ||
    exercise.type === "toefl_speaking_integrated"
  );
}

/**
 * Warm the Azure TTS Storage cache for every audio block of `exercise`,
 * before it is inserted into the pool. No-op for non-audio exercises (most
 * of the catalog). Never throws — any failure is logged and the row still
 * ships (cold), exactly like a first-serve synthesis failure degrades today.
 */
export async function prebakeExerciseMedia(exercise: Exercise): Promise<void> {
  try {
    if (!hasAudio(exercise)) return;

    const jobs = collectListeningAudioJobs(exercise);
    if (jobs.length === 0) return;

    const totalChars = jobs.reduce((sum, job) => sum + job.text.length, 0);
    const cap = ttsMaxChars();
    if (totalChars > cap) {
      console.warn("[pool] media pre-bake skipped: over char cap (row ships cold)", {
        type: exercise.type,
        totalChars,
        cap,
      });
      return;
    }

    await runWithConcurrency(jobs, ttsConcurrency(), (job) =>
      getOrCreateAudioUrl({
        text: job.text,
        voiceId: job.voiceId,
        locale: job.locale,
        contentType: "listening",
      }),
    );
  } catch (error) {
    console.warn("[pool] media pre-bake failed (row ships cold)", {
      type: exercise.type,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
