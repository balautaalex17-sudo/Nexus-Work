import type { Exercise } from "@/lib/exercises/types";
import { isListeningSlug } from "@/lib/exams/slugs";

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

export interface AudioBlock {
  key: string;
  speakerId: string;
  text: string;
}

/** Stable per-block audio cache key (one synthesized clip per block). */
export function audioBlockKey(segmentId: string, blockIndex: number): string {
  return `${segmentId}:b${blockIndex}`;
}

/**
 * Group consecutive same-speaker lines of a segment into synthesis blocks.
 * ElevenLabs is then called ONCE per block instead of once per line, which
 * collapses a many-line monologue (Part 2/3) to a single cold synthesis call
 * and slashes the "Preparing audio…" wait. Grouping is derived purely from the
 * line order, so the keys round-trip identically on the server (job builder)
 * and the client (player) — same contract as audioLineKey.
 */
export function segmentAudioBlocks(
  segmentId: string,
  lines: { speakerId: string; text: string }[],
): AudioBlock[] {
  const blocks: AudioBlock[] = [];
  for (const line of lines) {
    const last = blocks[blocks.length - 1];
    if (last && last.speakerId === line.speakerId) {
      last.text = `${last.text} ${line.text}`.trim();
    } else {
      blocks.push({
        key: audioBlockKey(segmentId, blocks.length),
        speakerId: line.speakerId,
        text: line.text.trim(),
      });
    }
  }
  return blocks;
}

export function isListeningExercise(exercise: Exercise): boolean {
  return isListeningSlug(exercise.type);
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
    case "ielts_listening_completion":
      return [
        {
          id: "recording",
          lines: exercise.lines,
          speakers: exercise.speakers,
        },
      ];
    case "ielts_listening_mcq":
    case "dele_listening_mcq":
    case "delf_listening_mcq":
    case "goethe_listening_mcq":
    case "toefl_listening_mcq":
      return [
        {
          id: "discussion",
          lines: exercise.lines,
          speakers: exercise.speakers,
        },
      ];
    case "dele_listening_matching":
    case "delf_listening_matching":
    case "goethe_listening_matching":
      return exercise.extracts.map((extract) => ({
        id: extract.id,
        lines: extract.lines,
        speakers: [extract.speaker],
      }));
    // TOEFL integrated tasks carry a lecture (integratedSource) synthesized through
    // this pipeline even though they are not listening slugs. Writing carries it
    // OPTIONALLY (only the integrated genre); the integrated speaking task always
    // does. The single segment id "lecture" round-trips with the player.
    case "writing_part1":
      return exercise.integratedSource
        ? [
            {
              id: "lecture",
              lines: exercise.integratedSource.lectureLines,
              speakers: [exercise.integratedSource.lectureSpeaker],
            },
          ]
        : [];
    case "toefl_speaking_integrated":
      return [
        {
          id: "lecture",
          lines: exercise.integratedSource.lectureLines,
          speakers: [exercise.integratedSource.lectureSpeaker],
        },
      ];
    default:
      return [];
  }
}
