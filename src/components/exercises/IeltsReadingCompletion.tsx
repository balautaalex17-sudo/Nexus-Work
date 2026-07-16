"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ExerciseProps } from "@/components/exercises/shared";
import { ExerciseFooter } from "@/components/exercises/ExerciseFooter";
import { ExerciseHeader } from "@/components/exercises/ExerciseHeader";
import { PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { ieltsReadingCompletionZod } from "@/lib/exercises/types";
import type { z } from "zod";

type Completion = z.infer<typeof ieltsReadingCompletionZod>;

export function IeltsReadingCompletion({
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
  const data = exercise as Completion;
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [localResults, setLocalResults] = useState<Record<string, boolean>>(results ?? {});
  const [retryingKey, setRetryingKey] = useState<string | null>(null);
  const range = PART_QUESTION_RANGE.ielts_reading_completion;
  const paragraphs = data.passage.split(/\n\s*\n/).filter(Boolean);
  const isReview = mode === "review";

  const handleChange = (key: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleRetry = async (key: string) => {
    if (!onRetry) return;
    const result = await onRetry(key, answers[key] ?? "");
    setLocalResults((prev) => ({ ...prev, [key]: Boolean(result?.accepted) }));
    setRetryingKey(null);
  };

  return (
    <>
      <ExerciseHeader partId="ielts_reading_completion" title={data.title} reading />

      <div className="paper-body reading-paper-body">
        <p style={{ margin: "0 0 20px", color: "var(--ink-light)", fontSize: "var(--text-sm)" }}>
          {t("completionLimit", { count: data.wordLimit })}
        </p>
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
            {data.items.map((item, index) => {
              const key = `gap${index + 1}`;
              const ok = localResults[key];
              const qNo = range.start + index;
              const isRetrying = retryingKey === key;
              const interactive = !isReview || isRetrying;
              const status =
                isReview && !isRetrying ? (ok ? "correct" : "incorrect") : undefined;

              return (
                <div key={item.id} className="reading-question-card">
                  <p style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, margin: 0, lineHeight: 1.7 }}>
                    <span className="reading-question-number">{qNo}</span>
                    {item.textBefore ? <span>{item.textBefore}</span> : null}
                    <input
                      type="text"
                      className={`answer-input${status ? ` ${status}` : ""}`}
                      disabled={!interactive}
                      value={answers[key] ?? ""}
                      onChange={(event) => handleChange(key, event.target.value)}
                      aria-label={t("answerNumber", { n: qNo })}
                    />
                    {item.textAfter ? <span>{item.textAfter}</span> : null}
                  </p>
                  {isReview && !ok ? (
                    <p style={{ margin: "8px 0 0", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      {!isRetrying ? <span className="answer-correct-reveal">{item.answer}</span> : null}
                      {onRetry ? (
                        isRetrying ? (
                          <button type="button" className="paper-link-btn" onClick={() => void handleRetry(key)}>
                            {t("checkAnswer")}
                          </button>
                        ) : (
                          <button type="button" className="paper-link-btn" onClick={() => setRetryingKey(key)}>
                            {t("tryAgain")}
                          </button>
                        )
                      ) : null}
                    </p>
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
