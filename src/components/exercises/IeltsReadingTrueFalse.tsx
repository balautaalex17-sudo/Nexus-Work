"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ExerciseProps } from "@/components/exercises/shared";
import { ExerciseFooter } from "@/components/exercises/ExerciseFooter";
import { ExerciseHeader } from "@/components/exercises/ExerciseHeader";
import { PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { ieltsReadingTfngZod } from "@/lib/exercises/types";
import type { z } from "zod";

type Tfng = z.infer<typeof ieltsReadingTfngZod>;

// The three IELTS verdicts. These are the exam's own answer tokens (printed in
// English on the real paper) and double as the radio VALUE the scorer matches
// exact (validators.ts), so they stay verbatim and are not localized.
const VERDICTS = ["True", "False", "Not Given"] as const;
const VERDICT_LABEL: Record<(typeof VERDICTS)[number], string> = {
  True: "TRUE",
  False: "FALSE",
  "Not Given": "NOT GIVEN",
};

export function IeltsReadingTrueFalse({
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
  const data = exercise as Tfng;
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [localResults, setLocalResults] = useState<Record<string, boolean>>(results ?? {});
  const [retryingKey, setRetryingKey] = useState<string | null>(null);
  const range = PART_QUESTION_RANGE.ielts_reading_tfng;
  const paragraphs = data.passage.split(/\n\s*\n/).filter(Boolean);
  const isReview = mode === "review";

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
      <ExerciseHeader partId="ielts_reading_tfng" title={data.title} reading />

      <div className="paper-body reading-paper-body">
        <div className="reading-layout">
          <article className="reading-passage-panel" aria-label={t("readingText")}>
            {paragraphs.map((paragraph, index) => (
              <section className="reading-paragraph" key={`p-${index}`}>
                <span className="reading-paragraph-number">{index + 1}</span>
                <p className="passage-text reading-passage-text">{paragraph}</p>
              </section>
            ))}
          </article>
          <aside className="reading-questions-panel" aria-label={t("questions")}>
            {data.statements.map((statement, index) => {
              const key = `q${index + 1}`;
              const ok = localResults[key];
              const qNo = range.start + index;
              const isRetrying = retryingKey === key;
              const interactive = !isReview || isRetrying;

              return (
                <div key={`${statement.id}-${index}`} className="reading-question-card">
                  <p className="reading-question-title">
                    <span className="reading-question-number">{qNo}</span>
                    {statement.text}
                  </p>
                  <div className="reading-options reading-options--inline">
                    {VERDICTS.map((verdict) => {
                      const isChosen = (answers[key] ?? "") === verdict;
                      const isCorrect = verdict === statement.correctAnswer;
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
                          key={verdict}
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
                            value={verdict}
                            checked={isChosen}
                            onChange={(event) => void handleSelect(key, event.target.value)}
                          />
                          <span className="reading-option__text">{VERDICT_LABEL[verdict]}</span>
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
          </aside>
        </div>
      </div>
    </>
  );
}
