"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ExerciseProps } from "@/components/exercises/shared";
import { ExerciseFooter } from "@/components/exercises/ExerciseFooter";
import { PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { ExerciseHeader } from "@/components/exercises/ExerciseHeader";
import { ieltsListeningMcqZod, partIdByType } from "@/lib/exercises/types";
import {
  useListeningAudio,
  segmentLineKeys,
  SequencePlayer,
  AudioStatusNotice,
} from "@/components/exercises/listeningAudio";
import { segmentAudioState, segmentShowsPlayer } from "@/lib/listening/audioKeys";
import type { z } from "zod";

type Mcq = z.infer<typeof ieltsListeningMcqZod>;

const alpha = ["A", "B", "C", "D"];

function Transcript({ exercise }: { exercise: Mcq }) {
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

export function IeltsListeningChoice({
  exercise,
  mode,
  initialAnswers,
  results,
  onSubmit,
  onRetry,
  submitting,
  footerActions,
}: ExerciseProps) {
  const t = useTranslations("practice.exercise");
  const data = exercise as Mcq;
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [localResults, setLocalResults] = useState<Record<string, boolean>>(results ?? {});
  const [retryingKey, setRetryingKey] = useState<string | null>(null);

  const { urls: audioUrls, status: audioStatus, failedKeys, retry: retryAudio } = useListeningAudio(exercise);

  // partId-aware so this renderer serves both ielts_listening_mcq and the DELE
  // listening MCQ slug, each showing its own heading/rubric/numbering.
  const partId = partIdByType[exercise.type];
  const range = PART_QUESTION_RANGE[partId];
  const isReview = mode === "review";

  const lineKeys = segmentLineKeys("discussion", data.lines);
  const segState = segmentAudioState(audioUrls, failedKeys, lineKeys);

  const handleSelect = async (key: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    if (retryingKey === key && onRetry) {
      const result = await onRetry(key, value);
      setLocalResults((prev) => ({ ...prev, [key]: Boolean(result?.accepted) }));
      setRetryingKey(null);
    }
  };

  return (
    <>
      <ExerciseHeader partId={partId} title={data.title} reading />

      <AudioStatusNotice status={audioStatus} onRetry={retryAudio} />

      <div className="paper-body reading-paper-body">
        <section className="reading-question-card">
          <p className="reading-question-title reading-question-title--plain">
            {data.speakers.map((speaker) => speaker.role).join(" Â· ")}
          </p>
          {segmentShowsPlayer(audioUrls, segState, lineKeys) ? (
            <SequencePlayer lineKeys={lineKeys} urls={audioUrls!} warming={segState === "playable"} />
          ) : null}
          {audioStatus === "failed" || segState === "failed" ? <Transcript exercise={data} /> : null}
        </section>

        <div className="grid gap-4" style={{ marginTop: 16 }}>
          {data.questions.map((question, index) => {
            const key = `q${index + 1}`;
            const ok = localResults[key];
            const qNo = range.start + index;
            const isRetrying = retryingKey === key;
            const interactive = !isReview || isRetrying;

            return (
              <div key={key} className="reading-question-card">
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
                    {t("tryAgain")}
                  </button>
                ) : null}
              </div>
            );
          })}

          {mode === "active" ? (
            <ExerciseFooter actions={footerActions}>
              <button
                type="button"
                className="submit-btn"
                disabled={submitting}
                onClick={() => onSubmit?.(answers)}
              >
                {submitting ? t("marking") : t("submitPaper")}
              </button>
              </ExerciseFooter>
          ) : null}
        </div>
      </div>
    </>
  );
}
