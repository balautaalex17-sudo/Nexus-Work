"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ExerciseProps } from "@/components/exercises/shared";
import { ExerciseFooter } from "@/components/exercises/ExerciseFooter";
import { PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { ExerciseHeader } from "@/components/exercises/ExerciseHeader";
import { ieltsListeningCompletionZod } from "@/lib/exercises/types";
import {
  useListeningAudio,
  segmentLineKeys,
  SequencePlayer,
  AudioStatusNotice,
} from "@/components/exercises/listeningAudio";
import { segmentAudioState, segmentShowsPlayer } from "@/lib/listening/audioKeys";
import type { z } from "zod";

type Completion = z.infer<typeof ieltsListeningCompletionZod>;

function Transcript({ exercise }: { exercise: Completion }) {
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

export function IeltsListeningCompletion({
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

  const { urls: audioUrls, status: audioStatus, failedKeys, retry: retryAudio } = useListeningAudio(exercise);

  const range = PART_QUESTION_RANGE.ielts_listening_completion;
  const isReview = mode === "review";

  const lineKeys = segmentLineKeys("recording", data.lines);
  const segState = segmentAudioState(audioUrls, failedKeys, lineKeys);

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
      <ExerciseHeader partId="ielts_listening_completion" title={data.title} reading />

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
          {data.items.map((item, index) => {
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
                  {item.textBefore ? <span>{item.textBefore}</span> : null}
                  <input
                    type="text"
                    value={value}
                    disabled={!editable}
                    onChange={(event) => handleChange(key, event.target.value)}
                    aria-label={t("answerNumber", { n: qNo })}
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
                  {item.textAfter ? <span>{item.textAfter}</span> : null}
                </p>

                {isReview && !isRetrying && ok === false ? (
                  <p style={{ margin: "8px 0 0", fontSize: "var(--text-xs, 12px)", color: "var(--ink-mid, #676256)" }}>
                    {t("correctAnswer")} <strong>{item.answer}</strong>
                  </p>
                ) : null}

                {isReview && ok === false && !isRetrying && onRetry ? (
                  <button type="button" className="paper-link-btn" onClick={() => setRetryingKey(key)}>
                    {t("tryAgain")}
                  </button>
                ) : null}

                {isRetrying ? (
                  <button type="button" className="paper-link-btn" onClick={() => void handleRetry(key)}>
                    {t("checkAnswer")}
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
