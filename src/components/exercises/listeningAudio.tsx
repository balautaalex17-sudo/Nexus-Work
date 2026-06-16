"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Exercise } from "@/lib/exercises/types";
import { audioLineKey } from "@/lib/listening/audioKeys";
import { ensureListeningAudioAction } from "@/actions/listening";

export type AudioStatus = "warming" | "ready" | "failed";

/**
 * Warm the listening audio once on mount. Idempotent and cache-backed: the
 * server action returns CDN URLs keyed by line. Shared by every listening part.
 */
export function useListeningAudio(exercise: Exercise) {
  const [urls, setUrls] = useState<Record<string, string> | null>(null);
  const [status, setStatus] = useState<AudioStatus>("warming");

  useEffect(() => {
    let cancelled = false;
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
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // warm once on mount; exercise is stable for the component's lifetime

  return { urls, status };
}

/** Ordered line keys for one segment (extract / monologue / interview). */
export function segmentLineKeys(segmentId: string, lineCount: number): string[] {
  return Array.from({ length: lineCount }, (_, i) => audioLineKey(segmentId, i));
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
      {isPlaying && playingLine !== null && (
        <span style={{ fontSize: "var(--text-xs, 12px)", color: "var(--ink-mid, #78786C)" }}>
          Line {playingLine + 1} / {lineCount}
        </span>
      )}
    </div>
  );
}
