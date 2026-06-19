"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Exercise } from "@/lib/exercises/types";
import { segmentAudioBlocks } from "@/lib/listening/audioKeys";
import { ensureListeningAudioAction } from "@/actions/listening";

export type AudioStatus = "warming" | "ready" | "failed";

// Safety net: if warming hasn't resolved by now, flip to "failed" so the
// transcript fallback appears instead of an endless "Preparing audio…". Cold
// synthesis is fast after merging same-speaker lines into one clip per block,
// so this is well clear of a legitimate cold run.
const WARMING_TIMEOUT_MS = 120000;

/**
 * Warm the listening audio once on mount. Idempotent and cache-backed: the
 * server action returns CDN URLs keyed by block. Shared by every listening part.
 */
export function useListeningAudio(exercise: Exercise) {
  const [urls, setUrls] = useState<Record<string, string> | null>(null);
  const [status, setStatus] = useState<AudioStatus>("warming");

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) setStatus((prev) => (prev === "warming" ? "failed" : prev));
    }, WARMING_TIMEOUT_MS);

    ensureListeningAudioAction(exercise)
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setUrls(result.urls);
          setStatus("ready");
        } else {
          setStatus("failed");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // warm once on mount; exercise is stable for the component's lifetime

  return { urls, status };
}

/** Ordered audio-block keys for one segment (extract / monologue / interview). */
export function segmentLineKeys(
  segmentId: string,
  lines: { speakerId: string; text: string }[],
): string[] {
  return segmentAudioBlocks(segmentId, lines).map((block) => block.key);
}

/** Shared warming / failure status chip used by every listening part. */
export function AudioStatusNotice({ status }: { status: AudioStatus }) {
  if (status === "ready") return null;

  const isWarming = status === "warming";
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        margin: "0 0 14px",
        padding: "6px 12px",
        borderRadius: 999,
        border: "1px solid var(--ink-mid, #DED8CF)",
        background: "var(--cream-soft, #FFFCF4)",
        fontSize: "var(--text-sm, 13px)",
        color: "var(--ink-mid, #78786C)",
      }}
    >
      {isWarming ? (
        <>
          <span className="audio-spinner" aria-hidden="true" /> Preparing audio…
        </>
      ) : (
        "Audio unavailable — read the transcript below."
      )}
    </div>
  );
}

/** True when every line of the segment has a ready URL. */
export function segmentHasAudio(
  status: AudioStatus,
  urls: Record<string, string> | null,
  lineKeys: string[],
): boolean {
  return status === "ready" && !!urls && lineKeys.every((key) => Boolean(urls[key]));
}

interface SequencePlayerProps {
  lineKeys: string[];
  urls: Record<string, string>;
}

/**
 * Plays an ordered list of cached clips back-to-back.
 *
 * `audio.play()` is called SYNCHRONOUSLY inside the click handler so the
 * browser keeps the user-gesture activation it requires — deferring play() to a
 * useEffect gets rejected by Chrome's autoplay policy (NotAllowedError), which
 * is why clicking previously did nothing. Subsequent lines chain from onEnded,
 * where the element is already activated.
 */
export function SequencePlayer({ lineKeys, urls }: SequencePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playingLine, setPlayingLine] = useState<number | null>(null);
  const indexRef = useRef(0);
  const lineCount = lineKeys.length;

  const playLine = useCallback(
    (index: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const url = urls[lineKeys[index]];
      if (!url) {
        setPlayingLine(null);
        return;
      }
      indexRef.current = index;
      audio.src = url;
      setPlayingLine(index);
      void audio.play().catch(() => setPlayingLine(null));
    },
    [lineKeys, urls],
  );

  const startPlayback = useCallback(() => playLine(0), [playLine]);

  const stopPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setPlayingLine(null);
  }, []);

  const handleEnded = useCallback(() => {
    const next = indexRef.current + 1;
    if (next < lineCount) playLine(next);
    else setPlayingLine(null);
  }, [lineCount, playLine]);

  const isPlaying = playingLine !== null;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "8px 0 4px" }}>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={audioRef} onEnded={handleEnded} style={{ display: "none" }} />
      <button
        type="button"
        onClick={isPlaying ? stopPlayback : startPlayback}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          minHeight: 40,
          padding: "8px 16px",
          borderRadius: 20,
          border: "1px solid var(--ink-mid, #DED8CF)",
          background: isPlaying ? "var(--ink-mid, #DED8CF)" : "var(--cream-soft, #FFFCF4)",
          cursor: "pointer",
          fontSize: "var(--text-sm, 13px)",
          fontWeight: 500,
          touchAction: "manipulation",
        }}
      >
        {isPlaying ? (
          <>
            <span style={{ fontSize: 10 }}>■</span> Stop
          </>
        ) : (
          <>
            <span style={{ fontSize: 10 }}>▶</span> Play audio
          </>
        )}
      </button>
      {isPlaying && playingLine !== null && lineCount > 1 && (
        <span style={{ fontSize: "var(--text-xs, 12px)", color: "var(--ink-mid, #78786C)" }}>
          Part {playingLine + 1} / {lineCount}
        </span>
      )}
    </div>
  );
}
