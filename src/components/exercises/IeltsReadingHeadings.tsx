"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { ExerciseProps } from "@/components/exercises/shared";
import { ExerciseFooter } from "@/components/exercises/ExerciseFooter";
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
  footerActions,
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
        <p className="eyebrow" style={{ margin: "0 0 12px" }}>
          {t("headingsBank")}
        </p>
        <div className="grid gap-3 md:grid-cols-2" style={{ marginBottom: 28 }}>
          {data.headings.map((heading) => {
            const usedBy = usedHeadings.get(heading.id);
            return (
              <div
                key={heading.id}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 10,
                  border: "1px solid var(--border)",
                  borderRadius: 4,
                  padding: "10px 14px",
                  opacity: usedBy ? 0.55 : 1,
                }}
              >
                <span className="keyword-pill">{heading.id}</span>
                <span style={{ fontSize: "var(--text-sm)", lineHeight: 1.5 }}>{heading.text}</span>
                {usedBy ? (
                  <span style={{ marginLeft: "auto", fontSize: "var(--text-xs)", color: "var(--ink-light)" }}>
                    Â· {usedBy}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="grid gap-4">
          {data.paragraphs.map((paragraph, index) => {
            const key = `q${index + 1}`;
            const ok = localResults[key];
            const qNo = range.start + index;
            const isRetrying = retryingKey === key;
            const interactive = !isReview || isRetrying;
            const chosen = answers[key] ?? "";

            return (
              <section className="reading-question-card" key={`${paragraph.id}-${index}`}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
                  <span className="reading-question-number">{qNo}</span>
                  <select
                    className="answer-select"
                    disabled={!interactive}
                    value={chosen}
                    onChange={(event) => void handleSelect(key, event.target.value)}
                    aria-label={`Paragraph ${qNo} heading`}
                    style={{
                      flex: "1 1 auto",
                      minWidth: 220,
                      borderColor:
                        isReview && ok !== undefined && !isRetrying
                          ? ok
                            ? "var(--correct)"
                            : "var(--incorrect)"
                          : undefined,
                    }}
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
                {isReview && ok === false && !isRetrying ? (
                  <p style={{ margin: "10px 0 0", display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <span className="answer-correct-reveal">
                      {paragraph.correctHeading}. {headingText(paragraph.correctHeading)}
                    </span>
                    {onRetry ? (
                      <button type="button" className="paper-link-btn" onClick={() => setRetryingKey(key)}>
                        {t("tryAgain")}
                      </button>
                    ) : null}
                  </p>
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
