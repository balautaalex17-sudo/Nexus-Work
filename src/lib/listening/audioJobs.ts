import type { Exercise } from "@/lib/exercises/types";
import { examVoiceLocale } from "@/lib/exams/registry";
import { listeningSegments, segmentAudioBlocks } from "@/lib/listening/audioKeys";
import { voiceForSpeaker } from "@/lib/listening/voices";

export interface AudioJob {
  lineKey: string;
  text: string;
  voiceId: string;
  locale: string;
}

/**
 * Flatten any listening exercise into the TTS work list the warm action runs.
 * Consecutive same-speaker lines are merged into ONE block (one synthesis call)
 * so a many-line monologue costs a single cold ElevenLabs request instead of N.
 * Voice is the one baked at generation time (`speaker.voiceId`), falling back to
 * the deterministic pool for exercises generated before voice baking existed.
 * Works for every listening part because it derives from `listeningSegments` —
 * no per-part branching lives here.
 */
export function collectListeningAudioJobs(exercise: Exercise): AudioJob[] {
  const jobs: AudioJob[] = [];
  const locale = examVoiceLocale(exercise.exam);

  for (const segment of listeningSegments(exercise)) {
    for (const block of segmentAudioBlocks(segment.id, segment.lines)) {
      const speaker =
        segment.speakers.find((s) => s.id === block.speakerId) ?? {
          id: block.speakerId,
          role: "narrator",
        };
      const voiceId =
        ("voiceId" in speaker && speaker.voiceId) ||
        voiceForSpeaker(speaker, segment.speakers, locale);

      jobs.push({
        lineKey: block.key,
        text: block.text,
        voiceId,
        locale,
      });
    }
  }

  return jobs;
}
