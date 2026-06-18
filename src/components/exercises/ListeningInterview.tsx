"use client";

import { useState } from "react";
import type { ExerciseProps } from "@/components/exercises/shared";
import { PART_INSTRUCTIONS, PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { listeningPart4Zod } from "@/lib/exercises/types";
import {
  useListeningAudio,
  segmentLineKeys,
  segmentHasAudio,
  SequencePlayer,
} from "@/components/exercises/listeningAudio";
import type { z } from "zod";

type Part4 = z.infer<typeof listeningPart4Zod>;

const alpha = ["A", "B", "C"];

function Transcript({ exercise }: { exercise: Part4 }) {
  const roleById = new Map(exercise.speakers.map((s) => [s.id, s.role]));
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
          <strong>{roleById.get(line.speakerId) ?? "Speaker"}:</strong> {line.text}
        </p>
      ))}
    </div>
  );
}

export function ListeningInterview({
  exercise,
  mode,
  initialAnswers,
  results,
  onSubmit,
  onRetry,
  submitting,
}: ExerciseProps) {
  const data = exercise as Part4;
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [localResults, setLocalResults] = useState<Record<string, boolean>>(results ?? {});
  const [retryingKey, setRetryingKey] = useState<string | null>(null);

  const { urls: audioUrls, status: audioStatus } = useListeningAudio(exercise);

  const meta = PART_INSTRUCTIONS.listening_part4;
  const range = PART_QUESTION_RANGE.listening_part4;
  const isReview = mode === "review";

  const lineKeys = segmentLineKeys("interview", data.lines.length);
  const hasAudio = segmentHasAudio(audioStatus, audioUrls, lineKeys);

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
        <section className="reading-question-card" style={{ marginBottom: 16 }}>
          <p className="reading-question-title reading-question-title--plain">{data.speakers.map((s) => s.role).join(" · ")}</p>
          {hasAudio && audioUrls ? <SequencePlayer lineKeys={lineKeys} urls={audioUrls} /> : null}
          {audioStatus === "failed" ? <Transcript exercise={data} /> : null}
        </section>

        <div className="grid gap-6">
          {data.questions.map((question, index) => {
            const key = `q${index + 1}`;
            const qNo = range.start + index;
            const ok = localResults[key];
            const isRetrying = retryingKey === key;
            const interactive = !isReview || isRetrying;

            return (
              <section key={key} className="reading-question-card">
                <p className="reading-question-title">
                  <span className="reading-question-number">{qNo}</span>
                  {question.question}
                </p>

                <div className="reading-options">
                  {question.options.map((option, optionIndex) => {
                    const isChosen = (answers[key] ?? "") === option;
                    const isCorrect = option === question.correctAnswer;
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
                  <button type="button" className="paper-link-btn" onClick={() => setRetryingKey(key)}>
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
