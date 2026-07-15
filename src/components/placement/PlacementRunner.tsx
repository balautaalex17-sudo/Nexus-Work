"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  answerPlacementAction,
  retakePlacementAction,
  startOrResumePlacementAction,
  type PlacementStep,
} from "@/actions/placement";
import { Button } from "@/components/ui/Button";
import type { PlacementQuestion } from "@/lib/placement/adaptive";
import type { PlacementResult } from "@/lib/placement/scoring";
import type { Exam } from "@/lib/exercises/types";
import { cn } from "@/lib/utils";

export function PlacementRunner({ initialExam }: { initialExam?: Exam }) {
  const t = useTranslations("practice");
  const tc = useTranslations("common");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [exam, setExam] = useState<Exam | null>(initialExam ?? null);
  const [examLabel, setExamLabel] = useState<string | null>(null);
  const [question, setQuestion] = useState<PlacementQuestion | null>(null);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const questionHeadingRef = useRef<HTMLParagraphElement>(null);

  const apply = useCallback((step: PlacementStep) => {
    setSessionId(step.sessionId);
    setExam(step.exam);
    setExamLabel(step.examLabel);
    setQuestion(step.question);
    setResult(step.result);
    setError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setSessionId(null);
    setExam(initialExam ?? null);
    setExamLabel(null);
    setQuestion(null);
    setResult(null);
    setError(null);
    startOrResumePlacementAction(initialExam)
      .then((response) => {
        if (cancelled) return;
        if ("error" in response) setError(t("placement.unavailable"));
        else apply(response);
      })
      .catch(() => {
        if (!cancelled) setError(t("placement.unavailable"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [apply, initialExam, t]);

  useEffect(() => {
    if (question) questionHeadingRef.current?.focus();
  }, [question]);

  const resync = useCallback(async (): Promise<boolean> => {
    try {
      const response = await startOrResumePlacementAction(exam ?? initialExam);
      if ("error" in response) return false;
      apply(response);
      return true;
    } catch {
      return false;
    }
  }, [apply, exam, initialExam]);

  const answer = (choice: string) => {
    if (!question || !sessionId || submitting) return;
    setSubmitting(true);
    setError(null);
    void (async () => {
      try {
        const response = await answerPlacementAction({ sessionId, itemId: question.id, choice });
        if ("error" in response) {
          const recovered = await resync();
          if (!recovered) setError(t("placement.unavailable"));
        } else {
          apply(response);
        }
      } catch {
        setError(t("placement.unavailable"));
      } finally {
        setSubmitting(false);
      }
    })();
  };

  const retake = () => {
    setSubmitting(true);
    setError(null);
    retakePlacementAction(exam ?? initialExam)
      .then((response) => {
        if ("error" in response) setError(t("placement.unavailable"));
        else apply(response);
      })
      .catch(() => setError(t("placement.unavailable")))
      .finally(() => setSubmitting(false));
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-8 text-center text-[#676256]">
        {tc("loading")}
      </div>
    );
  }

  if (result) {
    return (
      <ResultView
        result={result}
        exam={exam ?? initialExam ?? "FCE"}
        examLabel={examLabel ?? ""}
        onRetake={retake}
        retaking={submitting}
        error={error}
      />
    );
  }

  if (!question) {
    return (
      <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-8">
        <p role="alert" className="text-[#676256]">{error ?? t("placement.unavailable")}</p>
      </div>
    );
  }

  const skillLabel =
    question.skill === "reading" ? t("placement.skillReading") : t("placement.skillLanguageUse");

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold text-[#676256]">
          <span>{t("placement.question", { number: question.number })}</span>
          <span className="rounded-full bg-[#183F73]/8 px-2.5 py-0.5 text-right text-xs font-bold text-[#183F73]">
            {examLabel} · {question.level} · {skillLabel}
          </span>
        </div>
        <p className="text-xs text-[#6E6A5B]">
          {t("placement.adaptiveRange", { min: question.minQuestions, max: question.maxQuestions })}
        </p>
      </div>

      <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 sm:p-7">
        <p
          ref={questionHeadingRef}
          tabIndex={-1}
          className="font-display text-xl font-bold leading-snug text-[#2C2C24] outline-none"
        >
          {question.prompt}
        </p>
        <div className="mt-5 grid gap-2.5">
          {question.options.map((option) => (
            <button
              key={option}
              type="button"
              disabled={submitting}
              onClick={() => answer(option)}
              className={cn(
                "w-full rounded-xl border px-4 py-3.5 text-left text-[1.02rem] transition-colors",
                "border-[#DED8CF] bg-white text-[#2C2C24] hover:border-[#183F73]/60 hover:bg-[#183F73]/5",
                "active:scale-[0.99] disabled:opacity-60",
              )}
            >
              {option}
            </button>
          ))}
        </div>
        {submitting && (
          <p role="status" aria-live="polite" className="mt-4 text-center text-sm font-semibold text-[#676256]">
            {t("placement.checking")}
          </p>
        )}
        {error && <p role="alert" className="mt-4 text-sm font-bold text-[#A85448]">{error}</p>}
      </div>
    </div>
  );
}

function ResultView({
  result,
  exam,
  examLabel,
  onRetake,
  retaking,
  error,
}: {
  result: PlacementResult;
  exam: Exam;
  examLabel: string;
  onRetake: () => void;
  retaking: boolean;
  error: string | null;
}) {
  const t = useTranslations("practice");
  const resultHeadingRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    resultHeadingRef.current?.focus();
  }, []);

  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 md:p-8">
      <p className="eyebrow mb-2">{t("placement.estimatedLevel", { exam: examLabel })}</p>
      <p
        ref={resultHeadingRef}
        tabIndex={-1}
        className="font-display text-6xl font-bold text-[#183F73] outline-none"
      >
        {result.level}
      </p>
      <p className="mt-2 max-w-prose text-[#676256]">
        {t("placement.basedOn", { correct: result.correctCount, total: result.total, exam: examLabel })}
      </p>

      {result.perSkillReadiness.length > 0 && (
        <div className="mt-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">
            {t("placement.measuredReadiness")}
          </p>
          <div className="mt-3 space-y-4">
            {result.perSkillReadiness.map((skill) => (
              <div key={skill.skill}>
                <div className="mb-1 flex items-center justify-between text-sm font-semibold text-[#2C2C24]">
                  <span>
                    {skill.skill === "reading" ? t("placement.skillReading") : t("placement.skillLanguageUse")}
                  </span>
                  <span className="font-display font-bold">{skill.accuracyPct}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6DCCD]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#5D7052] to-[#183F73] transition-[width] duration-500"
                    style={{ width: `${skill.accuracyPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-snug text-[#6E6A5B]">{t("placement.measuredNote")}</p>
        </div>
      )}

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {result.breakdown.map((band) => (
          <div
            key={band.level}
            className="flex items-center justify-between rounded-md border border-[#DED8CF] bg-white/70 px-4 py-2"
          >
            <span className="font-bold text-[#2C2C24]">{band.level}</span>
            <span className="font-display font-bold text-[#4A4A40]">
              {band.correct}/{band.total}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap gap-3">
        <Link href={`/dashboard?exam=${exam}`}>
          <Button>{t("placement.seeDiagnostics")}</Button>
        </Link>
        <Link href={`/practice?exam=${exam}`}>
          <Button variant="outline">{t("placement.startPractising")}</Button>
        </Link>
        <Button variant="ghost" onClick={onRetake} disabled={retaking}>
          {retaking ? t("placement.starting") : t("placement.retake")}
        </Button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm font-bold text-[#A85448]">{error}</p>}
    </div>
  );
}
