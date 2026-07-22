"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import CircleArrowReload02Icon from "@hugeicons/core-free-icons/CircleArrowReload02Icon";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import type { Exercise } from "@/lib/exercises/types";
import { segmentBlockKeys, listeningSegments } from "@/lib/listening/audioKeys";
import { ensureListeningAudioAction, warmRemainingListeningAudioAction } from "@/actions/listening";

export type AudioStatus = "warming" | "playable" | "ready" | "failed";

// Safety net: if warming hasn't resolved by now, flip to "failed" so the
// transcript fallback appears instead of an endless "Preparing audio…". Cold
// synthesis is fast after merging same-speaker lines into capped blocks (the
// first block is even smaller so progressive playback starts in ~2-3s), so
// this is well clear of a legitimate cold run. The SAME duration also bounds
// the follow-up warm-remaining call (measured from when it starts) — either
// stage stalling this long means something is genuinely stuck.
const WARMING_TIMEOUT_MS = 120000;

// A refused warm-remaining call (typically the per-minute AI quota) is retried
// once after the minute window has had time to roll over.
const WARM_RETRY_DELAY_MS = 25000;

/**
 * Warm the listening audio progressively on mount. The FIRST call
 * (`scope: "first"`) synthesizes just the opening block so the player can
 * mount fast; once its urls are merged in, the "playable" status unlocks the
 * player while the rest keeps warming in the background via
 * `warmRemainingListeningAudioAction`. Idempotent and cache-backed: the server
 * action returns CDN URLs keyed by block. Shared by every listening part.
 *
 * State machine:
 * - "warming": nothing playable yet (first block not back, or the whole
 *   exercise still cold).
 * - "playable": the first block has a URL and MORE IS STILL ARRIVING — mount
 *   the player, keep the "preparing the rest" chip up. Individual segments
 *   beyond the first may still be fully unresolved; `segmentAudioState` (fed
 *   `urls` + `failedKeys`) decides per-segment whether to show a player, keep
 *   waiting, or fall back.
 * - "ready": warming FINISHED — nothing more will arrive. Usually that means
 *   every block has a URL, but a partial failure also lands here (with the
 *   permanently-missing keys in `failedKeys`) so the status chip doesn't claim
 *   "preparing…" forever; per-segment truth lives in `segmentAudioState`.
 * - "failed": the initial call failed outright, or warming gave up with
 *   nothing usable at all.
 */
export function useListeningAudio(exercise: Exercise) {
  const [urls, setUrls] = useState<Record<string, string> | null>(null);
  const [status, setStatus] = useState<AudioStatus>("warming");
  const [failedKeys, setFailedKeys] = useState<Set<string>>(() => new Set());
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    setUrls(null);
    setStatus("warming");
    setFailedKeys(new Set());

    // Local trackers mirror the exposed state so every branch below can read
    // the CURRENT merged picture synchronously — the whole flow is one
    // sequential async chain per mount, so no ref/state duplication is needed.
    let mergedUrls: Record<string, string> = {};
    let failedSet = new Set<string>();
    let statusValue: AudioStatus = "warming";

    const segments = listeningSegments(exercise);
    const allKeys = segments.flatMap((segment) => segmentBlockKeys(segment.id, segment.lines));
    // First key in flat playback order — matches the server's jobs[0] even if
    // an earlier segment produced no blocks (e.g. whitespace-only lines).
    const firstKey = allKeys[0];

    const pushUrls = (next: Record<string, string>) => {
      if (!next || Object.keys(next).length === 0) return;
      mergedUrls = { ...mergedUrls, ...next };
      setUrls((prev) => ({ ...(prev ?? {}), ...next }));
    };

    const pushFailed = (keys: Iterable<string>) => {
      let changed = false;
      const next = new Set(failedSet);
      for (const key of keys) {
        if (!next.has(key)) {
          next.add(key);
          changed = true;
        }
      }
      if (!changed) return;
      failedSet = next;
      setFailedKeys(next);
    };

    const updateStatus = (next: AudioStatus) => {
      statusValue = next;
      setStatus(next);
    };

    // Rule: no segment waits forever — anything still missing a URL when we
    // give up (timeout, or the warm-remaining call itself failing) is marked
    // failed so `segmentAudioState` degrades that segment to the transcript.
    const failAllMissing = () => {
      pushFailed(allKeys.filter((key) => !mergedUrls[key]));
    };

    const anyUrlPlayable = () => Object.keys(mergedUrls).length > 0;

    const warmTimer = setTimeout(() => {
      if (cancelled || statusValue !== "warming") return;
      failAllMissing();
      updateStatus("failed");
    }, WARMING_TIMEOUT_MS);
    timers.push(warmTimer);

    // Warming gave up (final warm failure or safety timeout): every key that
    // never arrived is marked failed so segments degrade to their transcript,
    // and the status goes terminal — "ready" if anything is playable (warming
    // is over; the chip must not claim "preparing…" forever), else "failed".
    const settleAfterWarmGaveUp = () => {
      failAllMissing();
      updateStatus(anyUrlPlayable() ? "ready" : "failed");
    };

    ensureListeningAudioAction(exercise, { scope: "first" })
      .then((result) => {
        if (cancelled) return;
        if (!result.ok) {
          console.error("listening audio: ensure(first) refused:", result.reason);
          updateStatus("failed");
          return;
        }
        pushUrls(result.urls);
        pushFailed(result.failed);

        if (result.pending.length === 0 && result.failed.length === 0) {
          // Everything is already resolved (e.g. a single-block segment, or a
          // fully-cached exercise) — the follow-up warm-remaining call would
          // just be a fast no-op replay, so skip it entirely.
          updateStatus("ready");
          return;
        }

        const hasFirst = Boolean(firstKey && mergedUrls[firstKey]);
        updateStatus(hasFirst ? "playable" : "warming");

        // Bounds the WHOLE warm-remaining phase (first attempt + one retry),
        // measured from when it starts — a slow "first" call doesn't eat into
        // this budget.
        const remainingTimer = setTimeout(() => {
          if (cancelled) return;
          settleAfterWarmGaveUp();
        }, WARMING_TIMEOUT_MS);
        timers.push(remainingTimer);

        // A refused/failed warm gets ONE retry after the rate-limit window has
        // moved on (the common refusal is the per-minute AI quota — an instant
        // fail-all here would reveal the transcript mid-exercise over a rate
        // limiter blip). Idempotent: already-synthesized blocks are cache hits.
        const runWarm = (attempt: number) => {
          warmRemainingListeningAudioAction(exercise)
            .then((warmResult) => {
              if (cancelled) return;
              if (warmResult.ok) {
                clearTimeout(remainingTimer);
                pushUrls(warmResult.urls);
                pushFailed(warmResult.failed);
                const stillMissing = allKeys.filter((key) => !mergedUrls[key]);
                if (stillMissing.length === 0) {
                  updateStatus("ready");
                } else {
                  pushFailed(stillMissing);
                  updateStatus(anyUrlPlayable() ? "ready" : "failed");
                }
                return;
              }
              console.error("listening audio: warm-remaining refused:", warmResult.reason);
              if (attempt === 0) {
                const retryTimer = setTimeout(() => {
                  if (!cancelled) runWarm(1);
                }, WARM_RETRY_DELAY_MS);
                timers.push(retryTimer);
              } else {
                clearTimeout(remainingTimer);
                settleAfterWarmGaveUp();
              }
            })
            .catch((error) => {
              if (cancelled) return;
              console.error("listening audio: warm-remaining threw:", error);
              if (attempt === 0) {
                const retryTimer = setTimeout(() => {
                  if (!cancelled) runWarm(1);
                }, WARM_RETRY_DELAY_MS);
                timers.push(retryTimer);
              } else {
                clearTimeout(remainingTimer);
                settleAfterWarmGaveUp();
              }
            });
        };
        runWarm(0);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("listening audio: ensure(first) threw:", error);
        updateStatus("failed");
      });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
    // Exercise is stable for the renderer's lifetime; `attempt` intentionally
    // reruns the complete cache/synthesis state machine after a manual retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return { urls, status, failedKeys, retry };
}

/** Ordered audio-block keys for one segment (extract / monologue / interview). */
export function segmentLineKeys(
  segmentId: string,
  lines: { speakerId: string; text: string }[],
): string[] {
  return segmentBlockKeys(segmentId, lines);
}

/** Shared warming / playable / failure status chip used by every listening part. */
export function AudioStatusNotice({
  status,
  onRetry,
}: {
  status: AudioStatus;
  onRetry?: () => void;
}) {
  const t = useTranslations("practice.listeningStatus");
  if (status === "ready") return null;

  if (status === "failed") {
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
          color: "var(--ink-mid, #676256)",
        }}
      >
        <span>{t("unavailable")}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            style={{
              minHeight: 44,
              border: 0,
              background: "transparent",
              color: "var(--sage-dark, #486040)",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {t("retry")}
          </button>
        )}
      </div>
    );
  }

  const label = status === "playable" ? t("preparingRest") : t("preparing");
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
        color: "var(--ink-mid, #676256)",
      }}
    >
      <span className="audio-spinner" aria-hidden="true" /> {label}
    </div>
  );
}

interface SequencePlayerProps {
  lineKeys: string[];
  urls: Record<string, string>;
  /**
   * True while the segment is still "playable" (some blocks may still be
   * arriving) — false once every block already has a URL ("complete"). Purely
   * informational: it gates the provisional "+" suffix on the total-time
   * label so a partially-warmed timeline never claims a final duration it
   * doesn't have yet.
   */
  warming?: boolean;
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
 * continuous timeline so the listener can scrub back and forth across the
 * whole extract/monologue/interview even though it is stored as separate
 * per-block clips. Provides play/pause, a seekable progress bar, elapsed/total
 * time, and volume.
 *
 * Progressive playback: `urls` may be missing entries for blocks still being
 * synthesized in the background (see `useListeningAudio`). Slots are POSITIONAL
 * (`lineKeys.map(key => urls[key] ?? null)`) rather than filtered, so a still-
 * missing block in the middle of the sequence is a real gap the player can
 * detect and buffer on, not a silent reindex. If the playhead reaches a slot
 * whose block hasn't arrived yet, playback pauses and shows a buffering chip;
 * arrival of that block's URL (a later `urls` prop update) resumes it
 * automatically if it was actively playing.
 *
 * Implementation notes:
 * - Clip durations are preloaded once per slot (metadata only, diffed by index
 *   so an already-resolved slot is never re-probed as `urls` keeps merging in
 *   new blocks) so the combined timeline length is known up front for however
 *   much has arrived; the global position maps to (clip index, offset).
 * - `audio.play()` runs SYNCHRONOUSLY inside the click/seek handler so the
 *   browser keeps the user-gesture activation it requires (deferring to an
 *   effect is rejected by Chrome's autoplay policy). Later clips chain from
 *   onEnded, and a buffered clip resumes from the urls-arrival effect — both
 *   are continuations of that same already-activated playback, not a fresh
 *   autoplay attempt, so they are safe. Never call `play()` from anywhere else.
 */
export function SequencePlayer({ lineKeys, urls, warming = false }: SequencePlayerProps) {
  const t = useTranslations("practice.player");
  const audioRef = useRef<HTMLAudioElement>(null);
  const slots = useMemo(() => lineKeys.map((key) => urls[key] ?? null), [lineKeys, urls]);

  const [durations, setDurations] = useState<(number | null)[]>(() =>
    new Array(lineKeys.length).fill(null),
  );
  const [time, setTime] = useState(0); // position across the whole timeline
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false); // playhead caught up to a not-yet-arrived block
  const [mediaError, setMediaError] = useState(false);
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(1);
  const indexRef = useRef(0);
  const playingRef = useRef(false);
  const pendingResumeRef = useRef(false);
  const waitingIndexRef = useRef<number | null>(null);
  const probedRef = useRef<Set<number>>(new Set());
  const prefetchedRef = useRef<Map<number, HTMLAudioElement>>(new Map());
  const mountedRef = useRef(true);

  useEffect(
    () => () => {
      mountedRef.current = false;
      // Stop playback promptly on unmount (exercise switch) — without this a
      // beat of audio can keep playing until the node is garbage-collected.
      audioRef.current?.pause();
      prefetchedRef.current.forEach((audio) => audio.removeAttribute("src"));
      prefetchedRef.current.clear();
    },
    [],
  );

  // Reset per-slot tracking if the segment's key list itself changes shape
  // (defensive — in practice each instance is keyed to one segment for its
  // whole lifetime, so this should not fire mid-session).
  useEffect(() => {
    if (durations.length !== lineKeys.length) {
      probedRef.current = new Set();
      setDurations(new Array(lineKeys.length).fill(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineKeys.length]);

  const knownTotal = useMemo(
    () => durations.reduce((sum: number, d) => sum + (d ?? 0), 0),
    [durations],
  );
  // The contiguous prefix of slots that are both present AND duration-known —
  // this is the only span we can safely seek within, since seeking further
  // would require knowing the length of a clip we haven't measured yet.
  const loadedPrefixCount = useMemo(() => {
    let i = 0;
    while (i < slots.length && slots[i] !== null && durations[i] !== null) i++;
    return i;
  }, [slots, durations]);
  const loadedDuration = useMemo(
    () => durations.slice(0, loadedPrefixCount).reduce((sum: number, d) => sum + (d ?? 0), 0),
    [durations, loadedPrefixCount],
  );
  const totalLabel = `${formatTime(knownTotal)}${warming ? "+" : ""}`;

  const offsetOf = useCallback(
    (i: number) => durations.slice(0, i).reduce((sum: number, d) => sum + (d ?? 0), 0),
    [durations],
  );

  // Preload each clip's duration (metadata only) as soon as its slot has a
  // URL. Diffed by index via `probedRef` so an already-probed slot is never
  // re-fetched as `urls` keeps merging in new blocks over time; `mountedRef`
  // (not a per-run cancel flag) guards the async callbacks so a probe started
  // in one effect run can still land safely even if `urls` changes again
  // before it resolves.
  useEffect(() => {
    slots.forEach((url, i) => {
      if (probedRef.current.has(i) || !url) return;
      probedRef.current.add(i);
      const probe = new Audio();
      probe.preload = "metadata";
      probe.src = url;
      const finish = (value: number) => {
        // Tear the probe down either way so it doesn't linger until GC.
        probe.onloadedmetadata = null;
        probe.onerror = null;
        probe.removeAttribute("src");
        if (!mountedRef.current) return;
        setDurations((prev) => {
          if (prev[i] === value) return prev;
          const next = [...prev];
          next[i] = value;
          return next;
        });
      };
      probe.onloadedmetadata = () => finish(Number.isFinite(probe.duration) ? probe.duration : 0);
      probe.onerror = () => finish(0);
    });
  }, [slots]);

  // Once playback has begun, pre-buffer only the next clip. This smooths the
  // block boundary without making optional tail audio compete with time to
  // first play on a slow network.
  useEffect(() => {
    if (!playing) return;
    const next = indexRef.current + 1;
    const url = slots[next];
    if (!url || prefetchedRef.current.has(next)) return;
    const preload = new Audio();
    preload.preload = "auto";
    preload.src = url;
    preload.load();
    prefetchedRef.current.set(next, preload);
  }, [playing, slots, time]);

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
      const url = slots[i];
      if (!audio || !url) return;
      setMediaError(false);
      indexRef.current = i;
      if (audio.src !== url) {
        audio.src = url;
        audio.load();
      }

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
    [slots],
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
    if (knownTotal > 0 && time >= knownTotal - 0.25) {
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
  }, [knownTotal, loadClip, time]);

  const seek = useCallback(
    (target: number) => {
      // A manual seek supersedes any buffered continuation — otherwise the
      // awaited block's arrival would yank the playhead forward and auto-play
      // over the position the user just chose. Reaching the gap again simply
      // re-enters the buffering state via handleEnded.
      setWaiting(false);
      waitingIndexRef.current = null;
      pendingResumeRef.current = false;
      const clamped = Math.min(Math.max(0, target), loadedDuration);
      let i = 0;
      let acc = 0;
      while (i < loadedPrefixCount - 1 && acc + (durations[i] ?? 0) <= clamped) {
        acc += durations[i] ?? 0;
        i += 1;
      }
      setTime(clamped);
      loadClip(i, clamped - acc, playingRef.current);
    },
    [durations, loadClip, loadedDuration, loadedPrefixCount],
  );

  // Jump back a few seconds on the combined timeline and resume playing,
  // regardless of whether playback was paused (replay implies "hear it again").
  const replay = useCallback(() => {
    playingRef.current = true;
    setPlaying(true);
    seek(Math.max(0, time - REPLAY_SECONDS));
  }, [seek, time]);

  const handleEnded = useCallback(() => {
    const next = indexRef.current + 1;
    if (next >= slots.length) {
      playingRef.current = false;
      setPlaying(false);
      setTime(knownTotal);
      return;
    }
    if (slots[next]) {
      loadClip(next, 0, true);
      return;
    }
    if (!warming) {
      // Warming is over, so this gap is permanent (the block failed) — park
      // at the end of what we have instead of buffering forever. The consumer
      // shows the transcript alongside for the missing tail.
      playingRef.current = false;
      setPlaying(false);
      setTime(knownTotal);
      return;
    }
    // The next block hasn't arrived yet — buffer. Remember whether we were
    // actively playing so its arrival (see the effect below) can resume
    // automatically; this is the same "continuation of an already-activated
    // element" precedent as the autoplay chain above, not a fresh gesture.
    pendingResumeRef.current = playingRef.current;
    waitingIndexRef.current = next;
    playingRef.current = false;
    setPlaying(false);
    setWaiting(true);
  }, [knownTotal, loadClip, slots, warming]);

  // Resume across a buffering gap once the awaited block's URL arrives — or
  // park if warming ended without it (that block is never coming).
  useEffect(() => {
    if (!waiting) return;
    const idx = waitingIndexRef.current;
    if (idx === null) return;
    if (!slots[idx]) {
      if (!warming) {
        setWaiting(false);
        waitingIndexRef.current = null;
        pendingResumeRef.current = false;
        setTime(knownTotal);
      }
      return;
    }
    setWaiting(false);
    waitingIndexRef.current = null;
    const shouldResume = pendingResumeRef.current;
    pendingResumeRef.current = false;
    loadClip(idx, 0, shouldResume);
  }, [slots, waiting, loadClip, warming, knownTotal]);

  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (audio) setTime(offsetOf(indexRef.current) + audio.currentTime);
  }, [offsetOf]);

  const handleMediaError = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    setWaiting(false);
    setMediaError(true);
  }, []);

  const retryMedia = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !slots[indexRef.current]) return;
    const localTime = Math.max(0, time - offsetOf(indexRef.current));
    audio.removeAttribute("src");
    audio.load();
    setMediaError(false);
    loadClip(indexRef.current, localTime, true);
  }, [loadClip, offsetOf, slots, time]);

  if (slots.length === 0) return null;

  const seekDisabled = loadedDuration <= 0;

  return (
    <div className="audio-player">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={audioRef}
        onEnded={handleEnded}
        onTimeUpdate={handleTimeUpdate}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onError={handleMediaError}
        preload="auto"
        style={{ display: "none" }}
      />
      <button
        type="button"
        className="audio-player__btn"
        onClick={togglePlay}
        disabled={waiting}
        aria-label={playing ? t("pause") : t("play")}
      >
        {playing ? "❚❚" : "▶"}
      </button>
      <button
        type="button"
        className="audio-player__btn"
        onClick={replay}
        disabled={seekDisabled}
        aria-label={t("replayLast", { n: REPLAY_SECONDS })}
        title={t("replayShort", { n: REPLAY_SECONDS })}
        style={{ gap: 1, fontSize: 11, fontWeight: 700 }}
      >
        <HugeiconsIcon icon={CircleArrowReload02Icon} size={15} strokeWidth={2} aria-hidden="true" />
        {REPLAY_SECONDS}
      </button>
      <span className="audio-player__time">{formatTime(time)}</span>
      <input
        type="range"
        className="audio-player__bar"
        min={0}
        max={loadedDuration || 0}
        step={0.1}
        value={Math.min(time, loadedDuration)}
        onChange={(e) => seek(Number(e.target.value))}
        disabled={seekDisabled}
        aria-label={t("seek")}
      />
      <span className="audio-player__time">{totalLabel}</span>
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
        <span aria-hidden="true" style={{ fontSize: 13, color: "var(--ink-mid, #676256)" }}>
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
      {waiting ? (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            marginLeft: 4,
            fontSize: "var(--text-xs, 12px)",
            color: "var(--ink-mid, #676256)",
          }}
        >
          <span className="audio-spinner" aria-hidden="true" /> {t("buffering")}
        </span>
      ) : null}
      {mediaError ? (
        <button
          type="button"
          className="audio-player__btn"
          onClick={retryMedia}
          aria-label={t("retryAudio")}
          title={t("retryAudio")}
          style={{ width: "auto", minWidth: 72, padding: "0 10px", fontSize: 12, fontWeight: 700 }}
        >
          {t("retry")}
        </button>
      ) : null}
    </div>
  );
}
