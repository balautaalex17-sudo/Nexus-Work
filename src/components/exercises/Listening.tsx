"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { ExerciseProps } from "@/components/exercises/shared";
import { PART_INSTRUCTIONS, PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { listeningPart1Zod } from "@/lib/exercises/types";
import { ensureListeningAudioAction } from "@/actions/listening";
import type { z } from "zod";

type Listening = z.infer<typeof listeningPart1Zod>;
type Extract = Listening["extracts"][number];

const alpha = ["A", "B", "C"];

// ─── Transcript ──────────────────────────────────────────────────────────────

function Transcript({ extract }: { extract: Extract }) {
  const roleById = new Map(extract.speakers.map((s) => [s.id, s.role]));

  return (
    <div
      style={{
        margin: "12px 0 16px",
        padding: "12px 16px",
        border: "1px solid var(--ink-mid, #DED8CF)",
        borderRadius: 12,
        background: "var(--cream-soft, #FFFCF4)",
        display: "flex",
        flexDirection: "column",
        gap: 6,
      }}
    >
      {extract.lines.map((line, i) => (
        <p key={i} style={{ margin: 0, lineHeight: 1.5 }}>
          <strong>{roleById.get(line.speakerId) ?? "Speaker"}:</strong> {line.text}
        </p>
      ))}
    </div>
  );
}

// ─── Per-extract audio player ─────────────────────────────────────────────────

interface ExtractPlayerProps {
  extract: Extract;
  urls: Record<string, string>;
}

function ExtractPlayer({ extract, urls }: ExtractPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playingLine, setPlayingLine] = useState<number | null>(null);

  const lineCount = extract.lines.length;
  const indexRef = useRef(0);

  // Play one line. Called SYNCHRONOUSLY from the click handler so the browser
  // keeps the user-gesture activation that audio.play() requires — calling
  // play() from a useEffect instead gets rejected by Chrome's autoplay policy
  // (NotAllowedError), which is why clicking previously did nothing. Subsequent
  // lines are chained from onEnded, where the element is already activated.
  const playLine = useCallback(
    (index: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const url = urls[`${extract.id}:${index}`];
      if (!url) {
        setPlayingLine(null);
        return;
      }
      indexRef.current = index;
      audio.src = url;
      setPlayingLine(index);
      void audio.play().catch(() => setPlayingLine(null));
    },
    [extract.id, urls],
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

// ─── Main component ───────────────────────────────────────────────────────────

export function Listening({
  exercise,
  mode,
  initialAnswers,
  results,
  onSubmit,
  onRetry,
  submitting,
}: ExerciseProps) {
  const data = exercise as Listening;
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [localResults, setLocalResults] = useState<Record<string, boolean>>(results ?? {});
  const [retryingKey, setRetryingKey] = useState<string | null>(null);

  // Audio warm state
  const [audioUrls, setAudioUrls] = useState<Record<string, string> | null>(null);
  const [audioStatus, setAudioStatus] = useState<"warming" | "ready" | "failed">("warming");

  const meta = PART_INSTRUCTIONS.listening_part1;
  const range = PART_QUESTION_RANGE.listening_part1;
  const isReview = mode === "review";

  // Eager warm: fire once on mount, idempotent (cache-backed)
  useEffect(() => {
    let cancelled = false;
    ensureListeningAudioAction(exercise)
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setAudioUrls(result.urls);
          setAudioStatus("ready");
        } else {
          setAudioStatus("failed");
        }
      })
      .catch(() => {
        if (!cancelled) setAudioStatus("failed");
      });
    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // warm once on mount; exercise is stable for the component's lifetime

  const handleSelect = async (key: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    if (retryingKey === key && onRetry) {
      const result = await onRetry(key, value);
      setLocalResults((prev) => ({ ...prev, [key]: result?.accepted === true }));
      setRetryingKey(null);
    }
  };

  return (
    <>
      <div className="part-header reading-part-header">
        <span className="part-header__label">{meta.heading}</span>
        <span className="part-header__title">{data.title}</span>
        <span className="part-header__marks">{range.marks}</span>
      </div>
      <div className="instructions-box reading-instructions-box">
        <strong>Instructions.</strong> {meta.instruction}
      </div>

      {audioStatus === "warming" && (
        <p
          style={{
            fontSize: "var(--text-xs, 12px)",
            color: "var(--ink-mid, #78786C)",
            margin: "0 0 8px",
          }}
        >
          Preparing audio…
        </p>
      )}

      {audioStatus === "failed" && (
        <p
          style={{
            fontSize: "var(--text-xs, 12px)",
            color: "var(--ink-mid, #78786C)",
            margin: "0 0 8px",
          }}
        >
          Audio unavailable — read the transcripts below.
        </p>
      )}

      <div className="paper-body reading-paper-body">
        <div className="grid gap-6">
          {data.extracts.map((extract, index) => {
            const key = `extract${index + 1}`;
            const qNo = range.start + index;
            const ok = localResults[key];
            const isRetrying = retryingKey === key;
            const interactive = !isReview || isRetrying;

            // Per-extract url subset
            const extractUrls: Record<string, string> = {};
            if (audioUrls) {
              for (let i = 0; i < extract.lines.length; i++) {
                const lineKey = `${extract.id}:${i}`;
                if (audioUrls[lineKey]) extractUrls[lineKey] = audioUrls[lineKey];
              }
            }
            const extractHasAudio =
              audioStatus === "ready" &&
              extract.lines.every((_, i) => Boolean(extractUrls[`${extract.id}:${i}`]));

            return (
              <section key={extract.id} className="reading-question-card">
                <p className="reading-question-title">
                  <span className="reading-question-number">{qNo}</span>
                  {extract.contextPrompt}
                </p>

                {extractHasAudio ? (
                  <ExtractPlayer extract={extract} urls={extractUrls} />
                ) : null}

                <Transcript extract={extract} />

                <p style={{ marginBottom: 12, fontWeight: 600 }}>{extract.question}</p>

                <div className="reading-options">
                  {extract.options.map((option, optionIndex) => {
                    const isChosen = (answers[key] ?? "") === option;
                    const isCorrect = option === extract.correctAnswer;
                    const optionStatus =
                      isReview && !isRetrying
                        ? isCorrect
                          ? "correct"
                          : isChosen
                            ? "incorrect"
                            : undefined
                        : undefined;

                    return (
                      <label
                        key={`${option}-${optionIndex}`}
                        className={[
                          "reading-option",
                          !interactive ? "reading-option--locked" : "",
                          optionStatus ? `reading-option--${optionStatus}` : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        <input
                          className="option-radio"
                          disabled={!interactive}
                          type="radio"
                          name={key}
                          value={option}
                          checked={isChosen}
                          onChange={(event) => void handleSelect(key, event.target.value)}
                        />
                        <span className="reading-option__text">
                          <strong className="reading-option__label">{alpha[optionIndex]}</strong>
                          {option}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {isReview && ok === false && !isRetrying && onRetry ? (
                  <button
                    type="button"
                    className="paper-link-btn"
                    onClick={() => setRetryingKey(key)}
                  >
                    Try again
                  </button>
                ) : null}
              </section>
            );
          })}

          {mode === "active" ? (
            <button
              type="button"
              className="submit-btn"
              disabled={submitting}
              onClick={() => onSubmit?.(answers)}
            >
              {submitting ? "Marking..." : "Submit paper"}
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
