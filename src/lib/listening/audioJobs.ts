import type { Exercise } from "@/lib/exercises/types";
import { audioLineKey, listeningSegments } from "@/lib/listening/audioKeys";
import { voiceForSpeaker } from "@/lib/listening/voices";

export interface AudioJob {
  lineKey: string;
  text: string;
  voiceId: string;
}

/**
 * Flatten any listening exercise into the per-line TTS work list the warm
 * action runs. Voice is the one baked at generation time (`speaker.voiceId`),
 * falling back to the deterministic pool for exercises generated before voice
 * baking existed. Works for every listening part because it derives from
 * `listeningSegments` — no per-part branching lives here.
 */
export function collectListeningAudioJobs(exercise: Exercise): AudioJob[] {
  const jobs: AudioJob[] = [];

  for (const segment of listeningSegments(exercise)) {
    segment.lines.forEach((line, lineIndex) => {
      const speaker =
        segment.speakers.find((s) => s.id === line.speakerId) ?? {
          id: line.speakerId,
          role: "narrator",
        };
      const voiceId =
        ("voiceId" in speaker && speaker.voiceId) ||
        voiceForSpeaker(speaker, segment.speakers);

      jobs.push({
        lineKey: audioLineKey(segment.id, lineIndex),
        text: line.text,
        voiceId,
      });
    });
  }

  return jobs;
}
