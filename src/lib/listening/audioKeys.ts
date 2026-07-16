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
 * Block-length caps. Azure F0 synth latency ≈ ~2s fixed + ~4.3ms/char
 * (measured 2026-07-16, active/listening-metrics.json), so an unbounded
 * same-speaker merge turns a ~2,800-char monologue into ONE ~13s call. Capping
 * blocks lets them synthesize in parallel; the segment's FIRST block gets a
 * smaller cap so the first playable clip lands fast (progressive playback).
 * Both caps are part of the client/server key contract — change them and every
 * existing cached clip re-keys (documented-acceptable one-time re-synth).
 */
export const MAX_BLOCK_CHARS = 800;
export const FIRST_BLOCK_CHARS = 450;

/**
 * Split an over-cap text into sentence-ish pieces, each at most `cap` chars.
 * Deterministic pure-ES regex on terminal punctuation — no Intl.Segmenter
 * (ICU differs between Node and browsers → keys would stop round-tripping)
 * and no lookbehind (older Safari fails at bundle PARSE time). A "sentence"
 * longer than the cap falls back to word-boundary packing.
 */
function splitLongText(text: string, cap: number): string[] {
  const sentences = text.match(/[^.!?…]+[.!?…]*["'’”)\]]*\s*/g) ?? [text];
  const out: string[] = [];
  let current = "";
  const flush = () => {
    if (current) out.push(current);
    current = "";
  };
  for (const raw of sentences) {
    const piece = raw.trim();
    if (!piece) continue;
    if (piece.length > cap) {
      // Monster sentence: pack whole words up to the cap.
      flush();
      let chunk = "";
      for (const word of piece.split(/\s+/)) {
        const candidate = chunk ? `${chunk} ${word}` : word;
        if (chunk && candidate.length > cap) {
          out.push(chunk);
          chunk = word;
        } else {
          chunk = candidate;
        }
      }
      current = chunk;
      flush();
      continue;
    }
    const candidate = current ? `${current} ${piece}` : piece;
    if (current && candidate.length > cap) {
      flush();
      current = piece;
    } else {
      current = candidate;
    }
  }
  flush();
  return out;
}

/**
 * Group consecutive same-speaker lines of a segment into synthesis blocks,
 * bounded by MAX_BLOCK_CHARS (and FIRST_BLOCK_CHARS for the segment's first
 * block). Azure is called ONCE per block; capped blocks parallelize, and a
 * small first block makes the first clip playable in ~2-3s cold instead of
 * ~13s for an unbounded monologue merge.
 *
 * Grouping is derived purely from the line order and lengths, so the keys
 * round-trip identically on the server (job builder) and the client (player)
 * — same contract as audioLineKey. This function must stay a deterministic
 * pure function of (segmentId, lines): no locale APIs, no randomness.
 */
export function segmentAudioBlocks(
  segmentId: string,
  lines: { speakerId: string; text: string }[],
): AudioBlock[] {
  const blocks: { speakerId: string; text: string }[] = [];
  const capFor = (blockIndex: number) =>
    blockIndex === 0 ? FIRST_BLOCK_CHARS : MAX_BLOCK_CHARS;

  for (const line of lines) {
    const text = line.text.trim();
    if (!text) continue;

    // Unit granularity: whole lines, except lines that must be split — any
    // line over MAX, and the segment's opening line over FIRST (so block 0
    // can close small and become playable fast).
    const unitCap =
      blocks.length === 0 && text.length > FIRST_BLOCK_CHARS
        ? FIRST_BLOCK_CHARS
        : MAX_BLOCK_CHARS;
    const units = text.length > unitCap ? splitLongText(text, unitCap) : [text];

    for (const unit of units) {
      const last = blocks[blocks.length - 1];
      if (last && last.speakerId === line.speakerId) {
        const candidate = `${last.text} ${unit}`;
        if (candidate.length <= capFor(blocks.length - 1)) {
          last.text = candidate;
          continue;
        }
      }
      blocks.push({ speakerId: line.speakerId, text: unit });
    }
  }

  return blocks.map((block, index) => ({
    key: audioBlockKey(segmentId, index),
    speakerId: block.speakerId,
    text: block.text,
  }));
}

/** Ordered block keys for one segment — the client player's lookup list. */
export function segmentBlockKeys(
  segmentId: string,
  lines: { speakerId: string; text: string }[],
): string[] {
  return segmentAudioBlocks(segmentId, lines).map((block) => block.key);
}

/**
 * Per-segment progressive readiness, derived purely from which block keys
 * have URLs (and which are known-failed). Shared by every listening component
 * so "playable vs complete vs failed" means the same thing everywhere.
 * - complete: every block of the segment has a URL — full player.
 * - failed:   a block can never arrive (synthesis failed) and the segment is
 *             incomplete — fall back to the transcript, same as today.
 * - playable: the FIRST block has a URL — mount the player, warm the tail.
 * - pending:  nothing usable yet.
 */
export type SegmentAudioState = "pending" | "playable" | "complete" | "failed";

export function segmentAudioState(
  urls: Record<string, string> | null,
  failedKeys: ReadonlySet<string> | null,
  blockKeys: string[],
): SegmentAudioState {
  if (blockKeys.length === 0) return "pending";
  const has = (key: string) => Boolean(urls && urls[key]);
  if (blockKeys.every(has)) return "complete";
  // A key counts as failed only while it has NO URL — an arriving URL always
  // wins over a stale failure mark (e.g. block 0 failed on the fast path but
  // the warm-remaining retry later synthesized it).
  if (failedKeys && blockKeys.some((key) => !has(key) && failedKeys.has(key))) {
    return "failed";
  }
  if (has(blockKeys[0])) return "playable";
  return "pending";
}

/**
 * Whether a segment should render its player. True for "playable"/"complete",
 * and ALSO for "failed" when a playable prefix exists — a permanently failed
 * tail block must never rip away audio the learner is already using (the
 * transcript renders alongside it for the missing part; the player parks at
 * the end of the loaded prefix).
 */
export function segmentShowsPlayer(
  urls: Record<string, string> | null,
  state: SegmentAudioState,
  blockKeys: string[],
): boolean {
  if (state === "playable" || state === "complete") return true;
  return state === "failed" && Boolean(urls && blockKeys[0] && urls[blockKeys[0]]);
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
