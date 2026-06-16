import type { Exercise } from "@/lib/exercises/types";

// Pure, client-safe module: the per-line audio cache key scheme and the
// normalization of any listening exercise into ordered audio "segments".
// Imported by BOTH the server warm action (job builder) and the client audio
// player so line keys round-trip identically. Must not import server-only code.

export interface ListeningSpeaker {
  id: string;
  role: string;
  voiceId?: string;
}

export interface ListeningSegment {
  id: string;
  lines: { speakerId: string; text: string }[];
  speakers: ListeningSpeaker[];
}

/**
 * Stable per-line audio cache key. The SAME function is used on the server
 * (when building synthesis jobs) and on the client (when looking up the URL to
 * play), so a drift here silently breaks playback.
 */
export function audioLineKey(segmentId: string, lineIndex: number): string {
  return `${segmentId}:${lineIndex}`;
}

export function isListeningExercise(exercise: Exercise): boolean {
  return exercise.type.startsWith("listening_");
}

/**
 * Normalize any listening exercise into ordered audio segments.
 * - Part 1 and Part 3 have multiple segments (one per extract).
 * - Part 2 and Part 4 have a single segment (the monologue / interview).
 * Non-listening exercises have no audio segments.
 *
 * New listening parts add their own case here (and a matching case is never
 * needed elsewhere — the player and the job builder both derive from this).
 */
export function listeningSegments(exercise: Exercise): ListeningSegment[] {
  switch (exercise.type) {
    case "listening_part1":
      return exercise.extracts.map((extract) => ({
        id: extract.id,
        lines: extract.lines,
        speakers: extract.speakers,
      }));
    case "listening_part2":
      return [
        {
          id: "monologue",
          lines: exercise.lines,
          speakers: [exercise.speaker],
        },
      ];
    case "listening_part3":
      return exercise.extracts.map((extract) => ({
        id: extract.id,
        lines: extract.lines,
        speakers: [extract.speaker],
      }));
    case "listening_part4":
      return [
        {
          id: "interview",
          lines: exercise.lines,
          speakers: exercise.speakers,
        },
      ];
    default:
      return [];
  }
}
