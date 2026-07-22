"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ExerciseProps } from "@/components/exercises/shared";
import { ExerciseFooter } from "@/components/exercises/ExerciseFooter";
import { PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { ExerciseHeader } from "@/components/exercises/ExerciseHeader";
import { listeningPart1Zod } from "@/lib/exercises/types";
import {
  useListeningAudio,
  segmentLineKeys,
  SequencePlayer,
  AudioStatusNotice,
} from "@/components/exercises/listeningAudio";
import { segmentAudioState, segmentShowsPlayer } from "@/lib/listening/audioKeys";
import type { z } from "zod";

type Listening = z.infer<typeof listeningPart1Zod>;
type Extract = Listening["extracts"][number];

const alpha = ["A", "B", "C"];

// â”€â”€â”€ Transcript â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Transcript({ extract }: { extract: Extract }) {
  const t = useTranslations("practice.exercise");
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
          {/* role + line.text are exercise content (R6); only the missing-role
              fallback label is chrome. */}
          <strong>{roleById.get(line.speakerId) ?? t("speakerFallback")}:</strong> {line.text}
        </p>
      ))}
    </div>
  );
}

// â”€â”€â”€ Main component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function Listening({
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
  const data = exercise as Listening;
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [localResults, setLocalResults] = useState<Record<string, boolean>>(results ?? {});
  const [retryingKey, setRetryingKey] = useState<string | null>(null);

  const { urls: audioUrls, status: audioStatus, failedKeys, retry: retryAudio } = useListeningAudio(exercise);

  const range = PART_QUESTION_RANGE.listening_part1;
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
      <ExerciseHeader partId="listening_part1" title={data.title} reading />

      <AudioStatusNotice status={audioStatus} onRetry={retryAudio} />

      <div className="paper-body reading-paper-body">
        <div className="grid gap-6">
          {data.extracts.map((extract, index) => {
            const key = `extract${index + 1}`;
            const qNo = range.start + index;
            const ok = localResults[key];
            const isRetrying = retryingKey === key;
            const interactive = !isReview || isRetrying;

            const lineKeys = segmentLineKeys(extract.id, extract.lines);
            const segState = segmentAudioState(audioUrls, failedKeys, lineKeys);

            return (
              <section key={extract.id} className="reading-question-card">
                <p className="reading-question-title">
                  <span className="reading-question-number">{qNo}</span>
                  {extract.contextPrompt}
                </p>

                {segmentShowsPlayer(audioUrls, segState, lineKeys) ? (
                  <SequencePlayer
                    lineKeys={lineKeys}
                    urls={audioUrls!}
                    warming={segState === "playable"}
                  />
                ) : null}

                {audioStatus === "failed" || segState === "failed" ? (
                  <Transcript extract={extract} />
                ) : null}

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
                    {t("tryAgain")}
                  </button>
                ) : null}
              </section>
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
