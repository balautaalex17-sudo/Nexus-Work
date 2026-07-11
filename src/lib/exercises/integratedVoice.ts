// TOEFL integrated writing: bake a voice onto the lecture speaker so the
// content-hash audio cache stays stable on replay (the writing generate path
// does not assign voices the way the listening path does). Extracted from
// generateExerciseAction so the pool fill path bakes the SAME voice — a pooled
// integrated-writing row must not reach the player voiceless.

import "server-only";

import type { Exam, Exercise } from "@/lib/exercises/types";
import { assignBritishVoices } from "@/lib/listening/voices";
import { examVoiceLocale } from "@/lib/exams/registry";

export async function ensureIntegratedLectureVoice(
  exercise: Exercise,
  exam: Exam,
): Promise<Exercise> {
  if (
    exercise.type !== "writing_part1" ||
    !exercise.integratedSource ||
    exercise.integratedSource.lectureSpeaker.voiceId
  ) {
    return exercise;
  }
  const [withVoice] = await assignBritishVoices(
    [{ speakers: [exercise.integratedSource.lectureSpeaker] }],
    { variation: "best", locale: examVoiceLocale(exam) },
  );
  const lectureSpeaker = withVoice.speakers[0];
  return {
    ...exercise,
    integratedSource: {
      ...exercise.integratedSource,
      lectureSpeaker,
      // Single-speaker lecture: pin each line to it so the baked voice
      // resolves (audioJobs matches by speakerId, else a generic narrator).
      lectureLines: exercise.integratedSource.lectureLines.map((line) => ({
        ...line,
        speakerId: lectureSpeaker.id,
      })),
    },
  };
}
