import type { SpeakingExercise } from "@/lib/exercises/types";

export type SpeakingSessionMode = "practice" | "exam";

export interface SpeakingTiming {
  /** Silence after speech before a turn closes automatically. */
  silenceMs: number;
  /** When the UI starts reassuring the learner that recording is still active. */
  pauseNoticeMs: number;
  /** Absolute safety limit so a broken detector cannot record forever. */
  maxTurnMs: number;
  /** MediaRecorder chunk interval. Small final chunks reduce lost audio on stop. */
  chunkMs: number;
}

const DISCUSSION_TYPES = new Set<SpeakingExercise["type"]>([
  "speaking_part3",
  "speaking_part4",
  "ielts_speaking_part3",
  "delf_speaking_interaction",
  "goethe_speaking_interaction",
]);

const LONG_TURN_TYPES = new Set<SpeakingExercise["type"]>([
  "ielts_speaking_part2",
  "dele_speaking_monologo",
  "delf_speaking_monologue",
  "goethe_speaking_monolog",
]);

/**
 * One source of truth for endpointing. Practice mode is deliberately more
 * forgiving than a timed mock, while both retain an absolute safety limit.
 */
export function speakingTiming(
  type: SpeakingExercise["type"],
  mode: SpeakingSessionMode,
): SpeakingTiming {
  if (LONG_TURN_TYPES.has(type)) {
    return {
      silenceMs: 5_500,
      pauseNoticeMs: 1_400,
      maxTurnMs: mode === "practice" ? 180_000 : 150_000,
      chunkMs: 250,
    };
  }

  if (
    type === "speaking_part2" ||
    type === "dele_speaking_photo" ||
    type === "toefl_speaking_independent" ||
    type === "toefl_speaking_integrated"
  ) {
    return {
      silenceMs: 5_000,
      pauseNoticeMs: 1_400,
      maxTurnMs: mode === "practice" ? 120_000 : 90_000,
      chunkMs: 250,
    };
  }

  if (DISCUSSION_TYPES.has(type)) {
    return {
      silenceMs: 4_500,
      pauseNoticeMs: 1_200,
      maxTurnMs: mode === "practice" ? 120_000 : 90_000,
      chunkMs: 250,
    };
  }

  return {
    silenceMs: 3_500,
    pauseNoticeMs: 1_200,
    maxTurnMs: mode === "practice" ? 90_000 : 60_000,
    chunkMs: 250,
  };
}
