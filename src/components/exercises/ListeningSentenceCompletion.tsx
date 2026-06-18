"use client";

import { useState } from "react";
import type { ExerciseProps } from "@/components/exercises/shared";
import { PART_INSTRUCTIONS, PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { listeningPart2Zod } from "@/lib/exercises/types";
import {
  useListeningAudio,
  segmentLineKeys,
  segmentHasAudio,
  SequencePlayer,
} from "@/components/exercises/listeningAudio";
import type { z } from "zod";

type Part2 = z.infer<typeof listeningPart2Zod>;

function Transcript({ exercise }: { exercise: Part2 }) {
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
      {exercise.lines.map((line, i) => (
        <p key={i} style={{ margin: 0, lineHeight: 1.5 }}>
          {line.text}
        </p>
      ))}
    </div>
  );
}

export function ListeningSentenceCompletion({
  exercise,
  mode,
  initialAnswers,
  results,
  onSubmit,
  onRetry,
  submitting,
}: ExerciseProps) {
  const data = exercise as Part2;
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [localResults, setLocalResults] = useState<Record<string, boolean>>(results ?? {});
  const [retryingKey, setRetryingKey] = useState<string | null>(null);

  const { urls: audioUrls, status: audioStatus } = useListeningAudio(exercise);

  const meta = PART_INSTRUCTIONS.listening_part2;
  const range = PART_QUESTION_RANGE.listening_part2;
  const isReview = mode === "review";

  const lineKeys = segmentLineKeys("monologue", data.lines.length);
  const hasAudio = segmentHasAudio(audioStatus, audioUrls, lineKeys);

  const handleChange = (key: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleRetry = async (key: string) => {
    if (!onRetry) return;
    const result = await onRetry(key, answers[key] ?? "");
    setLocalResults((prev) => ({ ...prev, [key]: result?.accepted === true }));
    setRetryingKey(null);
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
        <p style={{ fontSize: "var(--text-xs, 12px)", color: "var(--ink-mid, #78786C)", margin: "0 0 8px" }}>
          Preparing audio…
        </p>
      )}
      {audioStatus === "failed" && (
        <p style={{ fontSize: "var(--text-xs, 12px)", color: "var(--ink-mid, #78786C)", margin: "0 0 8px" }}>
          Audio unavailable — read the transcript below.
        </p>
      )}

      <div className="paper-body reading-paper-body">
        <section className="reading-question-card">
          <p className="reading-question-title reading-question-title--plain">{data.speaker.role}</p>
          {hasAudio && audioUrls ? <SequencePlayer lineKeys={lineKeys} urls={audioUrls} /> : null}
          {audioStatus === "failed" ? <Transcript exercise={data} /> : null}
        </section>

        <div className="grid gap-4" style={{ marginTop: 16 }}>
          {data.sentences.map((sentence, index) => {
            const key = `gap${index + 1}`;
            const qNo = range.start + index;
            const value = answers[key] ?? "";
            const ok = localResults[key];
            const isRetrying = retryingKey === key;
            const editable = !isReview || isRetrying;
            const reviewStatus =
              isReview && !isRetrying ? (ok ? "correct" : "incorrect") : undefined;

            return (
              <section key={key} className="reading-question-card">
                <p style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, margin: 0, lineHeight: 1.7 }}>
                  <span className="reading-question-number">{qNo}</span>
                  {sentence.textBefore ? <span>{sentence.textBefore}</span> : null}
                  <input
                    type="text"
                    value={value}
                    disabled={!editable}
                    onChange={(event) => handleChange(key, event.target.value)}
                    aria-label={`Answer ${qNo}`}
                    style={{
                      minWidth: 120,
                      padding: "4px 10px",
                      borderRadius: 8,
                      border: "1px solid var(--ink-mid, #DED8CF)",
                      background:
                        reviewStatus === "correct"
                          ? "rgba(93,112,82,0.12)"
                          : reviewStatus === "incorrect"
                            ? "rgba(193,92,92,0.10)"
                            : "var(--cream-soft, #FFFCF4)",
                      fontSize: "var(--text-sm, 14px)",
                    }}
                  />
                  {sentence.textAfter ? <span>{sentence.textAfter}</span> : null}
                </p>

                {isReview && !isRetrying && ok === false ? (
                  <p style={{ margin: "8px 0 0", fontSize: "var(--text-xs, 12px)", color: "var(--ink-mid, #78786C)" }}>
                    Correct answer: <strong>{sentence.answer}</strong>
                  </p>
                ) : null}

                {isReview && ok === false && !isRetrying && onRetry ? (
                  <button type="button" className="paper-link-btn" onClick={() => setRetryingKey(key)}>
                    Try again
                  </button>
                ) : null}

                {isRetrying ? (
                  <button type="button" className="paper-link-btn" onClick={() => void handleRetry(key)}>
                    Check answer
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
