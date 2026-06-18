"use client";

import { useState } from "react";
import type { ExerciseProps } from "@/components/exercises/shared";
import { PART_INSTRUCTIONS, PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { listeningPart3Zod } from "@/lib/exercises/types";
import {
  useListeningAudio,
  segmentLineKeys,
  segmentHasAudio,
  SequencePlayer,
} from "@/components/exercises/listeningAudio";
import type { z } from "zod";

type Part3 = z.infer<typeof listeningPart3Zod>;
type MatchExtract = Part3["extracts"][number];

const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

function Transcript({ extract }: { extract: MatchExtract }) {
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
          {line.text}
        </p>
      ))}
    </div>
  );
}

export function ListeningMultipleMatching({
  exercise,
  mode,
  initialAnswers,
  results,
  onSubmit,
  onRetry,
  submitting,
}: ExerciseProps) {
  const data = exercise as Part3;
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [localResults, setLocalResults] = useState<Record<string, boolean>>(results ?? {});
  const [retryingKey, setRetryingKey] = useState<string | null>(null);

  const { urls: audioUrls, status: audioStatus } = useListeningAudio(exercise);

  const meta = PART_INSTRUCTIONS.listening_part3;
  const range = PART_QUESTION_RANGE.listening_part3;
  const isReview = mode === "review";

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
          Audio unavailable — read the transcripts below.
        </p>
      )}

      <div className="paper-body reading-paper-body">
        {/* Shared option list A-H */}
        <section className="reading-question-card" style={{ marginBottom: 16 }}>
          <p className="reading-question-title reading-question-title--plain">What each speaker says</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {data.options.map((option, i) => (
              <p key={i} style={{ margin: 0, lineHeight: 1.5 }}>
                <strong>{LETTERS[i]}.</strong> {option}
              </p>
            ))}
          </div>
        </section>

        <div className="grid gap-6">
          {data.extracts.map((extract, index) => {
            const key = `prompt${index + 1}`;
            const qNo = range.start + index;
            const ok = localResults[key];
            const isRetrying = retryingKey === key;
            const interactive = !isReview || isRetrying;

            const lineKeys = segmentLineKeys(extract.id, extract.lines.length);
            const extractHasAudio = segmentHasAudio(audioStatus, audioUrls, lineKeys);

            return (
              <section key={extract.id} className="reading-question-card">
                <p className="reading-question-title">
                  <span className="reading-question-number">{qNo}</span>
                  {`Speaker ${index + 1} — ${extract.speaker.role}`}
                </p>

                {extractHasAudio && audioUrls ? (
                  <SequencePlayer lineKeys={lineKeys} urls={audioUrls} />
                ) : null}

                {audioStatus === "failed" ? <Transcript extract={extract} /> : null}

                <div className="reading-options">
                  {data.options.map((option, optionIndex) => {
                    const letter = LETTERS[optionIndex];
                    const isChosen = (answers[key] ?? "") === letter;
                    const isCorrect = letter === extract.correctOption;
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
                        key={letter}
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
                          value={letter}
                          checked={isChosen}
                          onChange={(event) => void handleSelect(key, event.target.value)}
                        />
                        <span className="reading-option__text">
                          <strong className="reading-option__label">{letter}</strong>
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
