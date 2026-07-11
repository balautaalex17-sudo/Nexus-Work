"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { ExerciseProps } from "@/components/exercises/shared";
import { ExerciseHeader } from "@/components/exercises/ExerciseHeader";
import { PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { ieltsReadingHeadingsZod } from "@/lib/exercises/types";
import type { z } from "zod";

type Headings = z.infer<typeof ieltsReadingHeadingsZod>;

export function IeltsReadingHeadings({
  exercise,
  mode,
  initialAnswers,
  results,
  onSubmit,
  onRetry,
  submitting,
}: ExerciseProps) {
  const t = useTranslations("practice.exercise");
  const data = exercise as Headings;
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers ?? {});
  const [localResults, setLocalResults] = useState<Record<string, boolean>>(results ?? {});
  const [retryingKey, setRetryingKey] = useState<string | null>(null);
  const range = PART_QUESTION_RANGE.ielts_reading_headings;
  const isReview = mode === "review";

  // Which heading ids are currently assigned (for the "used" overview in the bank).
  const usedHeadings = useMemo(() => {
    const map = new Map<string, number>();
    data.paragraphs.forEach((_, index) => {
      const chosen = answers[`q${index + 1}`];
      if (chosen) map.set(chosen, index + 1);
    });
    return map;
  }, [answers, data.paragraphs]);

  const handleSelect = async (key: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    if (retryingKey === key && onRetry && value) {
      const result = await onRetry(key, value);
      setLocalResults((prev) => ({ ...prev, [key]: Boolean(result?.accepted) }));
      setRetryingKey(null);
    }
  };

  const headingText = (id: string) => data.headings.find((h) => h.id === id)?.text ?? id;

  return (
    <>
      <ExerciseHeader partId="ielts_reading_headings" title={data.title} reading />

      <div className="paper-body reading-paper-body">
        <aside className="reading-headings-bank" aria-label={t("headingsBank")}>
          <p className="reading-headings-bank__title">{t("headingsBank")}</p>
          <ul className="reading-headings-bank__list">
            {data.headings.map((heading) => {
              const usedBy = usedHeadings.get(heading.id);
              return (
                <li
                  key={heading.id}
                  className={`reading-heading-option${usedBy ? " reading-heading-option--used" : ""}`}
                >
                  <strong>{heading.id}</strong> {heading.text}
                  {usedBy ? <span className="reading-heading-option__used"> · {usedBy}</span> : null}
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="reading-headings-paragraphs">
          {data.paragraphs.map((paragraph, index) => {
            const key = `q${index + 1}`;
            const ok = localResults[key];
            const qNo = range.start + index;
            const isRetrying = retryingKey === key;
            const interactive = !isReview || isRetrying;
            const chosen = answers[key] ?? "";

            return (
              <section className="reading-headings-paragraph" key={`${paragraph.id}-${index}`}>
                <div className="reading-headings-paragraph__head">
                  <span className="reading-paragraph-number">{qNo}</span>
                  <select
                    className="reading-heading-select"
                    disabled={!interactive}
                    value={chosen}
                    onChange={(event) => void handleSelect(key, event.target.value)}
                    aria-label={`Paragraph ${qNo} heading`}
                  >
                    <option value="">{t("chooseHeading")}</option>
                    {data.headings.map((heading) => (
                      <option key={heading.id} value={heading.id}>
                        {heading.id}. {heading.text}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="passage-text reading-passage-text">{paragraph.content}</p>
                {isReview && !isRetrying ? (
                  <p className="reading-heading-review">
                    <span
                      className={
                        chosen === paragraph.correctHeading
                          ? "reading-heading-review--correct"
                          : "reading-heading-review--incorrect"
                      }
                    >
                      {t("yourAnswer")}: {chosen ? `${chosen}. ${headingText(chosen)}` : "—"}
                    </span>
                    {chosen !== paragraph.correctHeading ? (
                      <span className="reading-heading-review--correct">
                        {" "}
                        {t("correctAnswer")}: {paragraph.correctHeading}. {headingText(paragraph.correctHeading)}
                      </span>
                    ) : null}
                  </p>
                ) : null}
                {isReview && ok === false && !isRetrying && onRetry ? (
                  <button type="button" className="paper-link-btn" onClick={() => setRetryingKey(key)}>
                    {t("tryAgain")}
                  </button>
                ) : null}
              </section>
            );
          })}
          {mode === "active" ? (
            <div className="exercise-submit-row md:contents">
              <button
                type="button"
                className="submit-btn"
                disabled={submitting}
                onClick={() => onSubmit?.(answers)}
              >
                {submitting ? t("marking") : t("submitPaper")}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
