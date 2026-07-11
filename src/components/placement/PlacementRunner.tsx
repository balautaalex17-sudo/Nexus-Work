"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import {
  answerPlacementAction,
  retakePlacementAction,
  startOrResumePlacementAction,
  type PlacementStep,
} from "@/actions/placement";
import type { PlacementQuestion } from "@/lib/placement/adaptive";
import type { PlacementResult } from "@/lib/placement/scoring";

// Adaptive placement runner: ONE question per screen, the level steps to the
// learner's edge, and the result shows per-measurable-skill readiness (reading +
// Use of English) — the honest scores. State is server-backed so a refresh
// resumes. Writing/Speaking/Listening readiness is NOT shown here (it comes from
// graded practice history, never from MCQs).

const SKILL_LABEL: Record<string, string> = {
  reading: "Reading",
  "use-of-english": "Use of English",
};

export function PlacementRunner() {
  const t = useTranslations("practice");
  const tc = useTranslations("common");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState<PlacementQuestion | null>(null);
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = (step: PlacementStep) => {
    setSessionId(step.sessionId);
    setQuestion(step.question);
    setResult(step.result);
  };

  useEffect(() => {
    let cancelled = false;
    startOrResumePlacementAction().then((res) => {
      if (cancelled) return;
      if ("error" in res) setError(res.error);
      else apply(res);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const answer = (choice: string) => {
    if (!question || !sessionId || submitting) return;
    setSubmitting(true);
    setError(null);
    answerPlacementAction({ sessionId, itemId: question.id, choice }).then((res) => {
      setSubmitting(false);
      if ("error" in res) setError(res.error);
      else apply(res);
    });
  };

  const retake = () => {
    setSubmitting(true);
    setError(null);
    retakePlacementAction().then((res) => {
      setSubmitting(false);
      if ("error" in res) setError(res.error);
      else {
        setResult(null);
        apply(res);
      }
    });
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-8 text-center text-[#676256]">{tc("loading")}</div>
    );
  }

  if (result) return <ResultView result={result} onRetake={retake} retaking={submitting} />;

  if (!question) {
    return (
      <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-8">
        <p className="text-[#676256]">{error ?? t("placement.unavailable")}</p>
      </div>
    );
  }

  const progress = Math.min(100, Math.round((question.number / question.maxQuestions) * 100));

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between text-sm font-semibold text-[#676256]">
          <span>{t("placement.question", { number: question.number })}</span>
          <span className="rounded-full bg-[#183F73]/8 px-2.5 py-0.5 text-xs font-bold text-[#183F73]">
            {question.level} · {SKILL_LABEL[question.skill] ?? question.skill}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6DCCD]">
          <div className="h-full rounded-full bg-[#183F73] transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 sm:p-7">
        <p className="font-display text-xl font-bold leading-snug text-[#2C2C24]">{question.prompt}</p>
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
        {submitting && <p className="mt-4 text-center text-sm font-semibold text-[#676256]">{t("placement.checking")}</p>}
        {error && <p className="mt-4 text-sm font-bold text-[#A85448]">{error}</p>}
      </div>
    </div>
  );
}

function ResultView({
  result,
  onRetake,
  retaking,
}: {
  result: PlacementResult;
  onRetake: () => void;
  retaking: boolean;
}) {
  const t = useTranslations("practice");
  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 md:p-8">
      <p className="eyebrow mb-2">{t("placement.estimatedLevel")}</p>
      <p className="font-display text-6xl font-bold text-[#183F73]">{result.level}</p>
      <p className="mt-2 max-w-prose text-[#676256]">
        {t("placement.basedOn", { correct: result.correctCount, total: result.total })}
      </p>

      {result.perSkillReadiness.length > 0 && (
        <div className="mt-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">{t("placement.measuredReadiness")}</p>
          <div className="mt-3 space-y-4">
            {result.perSkillReadiness.map((s) => (
              <div key={s.skill}>
                <div className="mb-1 flex items-center justify-between text-sm font-semibold text-[#2C2C24]">
                  <span>{SKILL_LABEL[s.skill] ?? s.skill}</span>
                  <span className="font-display font-bold">{s.accuracyPct}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6DCCD]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#5D7052] to-[#183F73] transition-[width] duration-500"
                    style={{ width: `${s.accuracyPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-snug text-[#6E6A5B]">
            {t("placement.measuredNote")}
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {result.breakdown.map((b) => (
          <div
            key={b.level}
            className="flex items-center justify-between rounded-md border border-[#DED8CF] bg-white/70 px-4 py-2"
          >
            <span className="font-bold text-[#2C2C24]">{b.level}</span>
            <span className="font-display font-bold text-[#4A4A40]">
              {b.correct}/{b.total}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/dashboard">
          <Button>{t("placement.seeDiagnostics")}</Button>
        </Link>
        <Link href="/practice">
          <Button variant="outline">{t("placement.startPractising")}</Button>
        </Link>
        <Button variant="ghost" onClick={onRetake} disabled={retaking}>
          {retaking ? t("placement.starting") : t("placement.retake")}
        </Button>
      </div>
    </div>
  );
}
