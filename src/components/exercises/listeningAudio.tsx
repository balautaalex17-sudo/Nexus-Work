"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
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
  const t = useTranslations("practice.listeningStatus");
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
          <span className="audio-spinner" aria-hidden="true" /> {t("preparing")}
        </>
      ) : (
        t("unavailable")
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

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;
const REPLAY_SECONDS = 5;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Full audio player over an ordered list of cached clips, presented as ONE
 * continuous timeline so the listener can scrub back and forth across the whole
 * extract/monologue/interview even though it is stored as separate per-block
 * clips. Provides play/pause, a seekable progress bar, elapsed/total time, and
 * volume.
 *
 * Implementation notes:
 * - Clip durations are preloaded once (metadata only) so the combined timeline
 *   length is known up front; the global position maps to (clip index, offset).
 * - `audio.play()` runs SYNCHRONOUSLY inside the click/seek handler so the
 *   browser keeps the user-gesture activation it requires (deferring to an
 *   effect is rejected by Chrome's autoplay policy). Later clips chain from
 *   onEnded, where the element is already activated.
 */
export function SequencePlayer({ lineKeys, urls }: SequencePlayerProps) {
  const t = useTranslations("practice.player");
  const audioRef = useRef<HTMLAudioElement>(null);
  const urlList = useMemo(
    () => lineKeys.map((key) => urls[key]).filter((u): u is string => Boolean(u)),
    [lineKeys, urls],
  );

  const [durations, setDurations] = useState<number[] | null>(null);
  const [time, setTime] = useState(0); // position across the whole timeline
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(1);
  const indexRef = useRef(0);
  const playingRef = useRef(false);

  const total = useMemo(
    () => (durations ? durations.reduce((sum, d) => sum + d, 0) : 0),
    [durations],
  );
  const offsetOf = useCallback(
    (i: number) => (durations ? durations.slice(0, i).reduce((sum, d) => sum + d, 0) : 0),
    [durations],
  );

  // Preload each clip's duration (metadata only) so the scrubber knows the
  // full length before playback starts.
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      urlList.map(
        (url) =>
          new Promise<number>((resolve) => {
            const probe = new Audio();
            probe.preload = "metadata";
            probe.src = url;
            probe.onloadedmetadata = () =>
              resolve(Number.isFinite(probe.duration) ? probe.duration : 0);
            probe.onerror = () => resolve(0);
          }),
      ),
    ).then((found) => {
      if (!cancelled) setDurations(found);
    });
    return () => {
      cancelled = true;
    };
  }, [urlList]);

  // Keep the element volume in sync (persists across src swaps).
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // Keep playback speed in sync. Setting `defaultPlaybackRate` too is what makes
  // the rate persist across clip-block changes: the media load algorithm resets
  // `playbackRate` to `defaultPlaybackRate` whenever `loadClip` swaps `src`.
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.defaultPlaybackRate = rate;
      audio.playbackRate = rate;
    }
  }, [rate]);

  const loadClip = useCallback(
    (i: number, localTime: number, autoplay: boolean) => {
      const audio = audioRef.current;
      if (!audio || !urlList[i]) return;
      indexRef.current = i;
      if (audio.src !== urlList[i]) audio.src = urlList[i];

      const applyTime = () => {
        try {
          audio.currentTime = localTime;
        } catch {
          /* seeking before metadata is ready — ignored, retried below */
        }
      };
      if (audio.readyState >= 1) applyTime();
      else audio.addEventListener("loadedmetadata", applyTime, { once: true });

      if (autoplay) {
        playingRef.current = true;
        setPlaying(true);
        void audio.play().catch(() => {
          playingRef.current = false;
          setPlaying(false);
        });
      }
    },
    [urlList],
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playingRef.current) {
      audio.pause();
      playingRef.current = false;
      setPlaying(false);
      return;
    }
    // Restart from the top if we're parked at the end.
    if (total > 0 && time >= total - 0.25) {
      setTime(0);
      loadClip(0, 0, true);
      return;
    }
    if (!audio.src) {
      loadClip(indexRef.current, 0, true);
      return;
    }
    playingRef.current = true;
    setPlaying(true);
    void audio.play().catch(() => {
      playingRef.current = false;
      setPlaying(false);
    });
  }, [loadClip, time, total]);

  const seek = useCallback(
    (target: number) => {
      if (!durations) return;
      let i = 0;
      let acc = 0;
      while (i < durations.length - 1 && acc + durations[i] <= target) {
        acc += durations[i];
        i += 1;
      }
      setTime(target);
      loadClip(i, target - acc, playingRef.current);
    },
    [durations, loadClip],
  );

  // Jump back a few seconds on the combined timeline and resume playing,
  // regardless of whether playback was paused (replay implies "hear it again").
  const replay = useCallback(() => {
    if (!durations) return;
    playingRef.current = true;
    setPlaying(true);
    seek(Math.max(0, time - REPLAY_SECONDS));
  }, [durations, seek, time]);

  const handleEnded = useCallback(() => {
    const next = indexRef.current + 1;
    if (next < urlList.length) {
      loadClip(next, 0, true);
    } else {
      playingRef.current = false;
      setPlaying(false);
      setTime(total);
    }
  }, [loadClip, total, urlList.length]);

  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (audio) setTime(offsetOf(indexRef.current) + audio.currentTime);
  }, [offsetOf]);

  if (urlList.length === 0) return null;

  return (
    <div className="audio-player">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={audioRef}
        onEnded={handleEnded}
        onTimeUpdate={handleTimeUpdate}
        preload="metadata"
        style={{ display: "none" }}
      />
      <button
        type="button"
        className="audio-player__btn"
        onClick={togglePlay}
        aria-label={playing ? t("pause") : t("play")}
      >
        {playing ? "❚❚" : "▶"}
      </button>
      <button
        type="button"
        className="audio-player__btn"
        onClick={replay}
        disabled={!durations || total === 0}
        aria-label={t("replayLast", { n: REPLAY_SECONDS })}
        title={t("replayShort", { n: REPLAY_SECONDS })}
        style={{ gap: 1, fontSize: 11, fontWeight: 700 }}
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="1 4 1 10 7 10" />
          <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
        </svg>
        {REPLAY_SECONDS}
      </button>
      <span className="audio-player__time">{formatTime(time)}</span>
      <input
        type="range"
        className="audio-player__bar"
        min={0}
        max={total || 0}
        step={0.1}
        value={Math.min(time, total)}
        onChange={(e) => seek(Number(e.target.value))}
        disabled={!durations || total === 0}
        aria-label={t("seek")}
      />
      <span className="audio-player__time">{formatTime(total)}</span>
      <button
        type="button"
        className="audio-player__btn"
        onClick={() => {
          const i = (PLAYBACK_RATES as readonly number[]).indexOf(rate);
          setRate(PLAYBACK_RATES[(i + 1) % PLAYBACK_RATES.length] ?? 1);
        }}
        aria-label={t("playbackSpeed", { rate })}
        title={t("playbackSpeedTitle")}
        style={{ width: "auto", minWidth: 46, padding: "0 10px", fontSize: 12, fontWeight: 700 }}
      >
        {rate}×
      </button>
      <span className="audio-player__vol-wrap">
        <span aria-hidden="true" style={{ fontSize: 13, color: "var(--ink-mid, #78786C)" }}>
          🔊
        </span>
        <input
          type="range"
          className="audio-player__vol"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-label={t("volume")}
        />
      </span>
    </div>
  );
}
