"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  generateSimilarDrillSetAction,
  submitSimilarDrillSetAction,
} from "@/actions/practice";
import type {
  SimilarDrillSetItem,
  SimilarDrillSetResult,
} from "@/actions/practice-types";
import type { MistakeRow } from "@/actions/history";
import { Button } from "@/components/ui/Button";
import { ScoreSummary } from "@/components/ScoreSummary";
import { ExplanationCard } from "@/components/exercises/ExplanationCard";
import { cn } from "@/lib/utils";

interface SimilarMistakePracticeSessionProps {
  mistakes: MistakeRow[];
  title: string;
  description?: string;
  onOpenDrillSets?: () => void;
  onOpenMistakes?: () => void;
}

function refKey(ref: { attemptId: string; itemKey: string }) {
  return `${ref.attemptId}::${ref.itemKey}`;
}

const GAP_TOKEN_SPLIT_RE = /(\[gap\d*\]|\(gap\d*\)|\{gap\d*\}|<gap\d*>|\bgap\d+\b|_{3,})/gi;

function isGapTokenSegment(segment: string) {
  return /^(?:\[gap\d*\]|\(gap\d*\)|\{gap\d*\}|<gap\d*>|gap\d+|_{3,})$/i.test(segment.trim());
}

function renderPromptWithBlanks(text: string) {
  const parts = text.split(GAP_TOKEN_SPLIT_RE);
  return parts.map((segment, index) => {
    if (isGapTokenSegment(segment)) {
      return (
        <span
          key={index}
          className="mx-1 inline-block min-w-[3.5em] border-b-2 border-[#2C2C24]/70 align-baseline"
        >
          &nbsp;
        </span>
      );
    }
    return <span key={index}>{segment}</span>;
  });
}

function renderPassageWithBlanks(text: string) {
  const parts = text.split(GAP_TOKEN_SPLIT_RE);
  return parts.map((segment, index) => {
    if (isGapTokenSegment(segment)) {
      return (
        <span
          key={index}
          className="mx-1 inline-block min-w-[3.5em] border-b-2 border-[#2C2C24]/70 align-baseline"
        >
          &nbsp;
        </span>
      );
    }
    return <span key={index}>{segment}</span>;
  });
}

function previewText(value: string, maxLength = 170) {
  const cleaned = value.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength).trim()}...`;
}

function CorrectionReview({
  drills,
  results,
  answers,
  score,
  maxScore,
}: {
  drills: SimilarDrillSetItem[];
  results: Record<string, SimilarDrillSetResult>;
  answers: Record<string, string>;
  score: number;
  maxScore: number;
}) {
  const t = useTranslations("mistakes");
  const correct = drills.filter((entry) => results[refKey(entry.ref)]?.accepted);
  const mistakes = drills.filter((entry) => {
    const result = results[refKey(entry.ref)];
    return result && !result.accepted;
  });

  const renderRow = (entry: SimilarDrillSetItem, accepted: boolean) => {
    const key = refKey(entry.ref);
    const result = results[key];
    const yourAnswer = (answers[key] ?? "").trim();

    return (
      <article
        key={key}
        className={cn(
          "rounded-2xl border bg-white/70 p-4",
          accepted ? "border-[#5D7052]/20" : "border-[#A85448]/20",
        )}
      >
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-full px-3 py-1 text-xs font-bold",
              accepted ? "bg-[#5D7052]/10 text-[#5D7052]" : "bg-[#A85448]/10 text-[#A85448]",
            )}
          >
            {accepted ? t("session.correct") : t("similar.needsWork")}
          </span>
          <span className="text-xs font-bold uppercase tracking-widest text-[#676256]">
            {entry.source.partName}
          </span>
        </div>
        <p className="font-display text-lg leading-snug text-[#2C2C24]">
          {previewText(entry.drill.prompt)}
        </p>
        <div className="mt-3 grid gap-2 text-sm md:grid-cols-2">
          <p>
            <span className="font-bold uppercase tracking-wider text-[#676256]">{t("similar.youWrote")} </span>
            <span className={accepted ? "font-bold text-[#5D7052]" : "font-bold text-[#A85448]"}>
              {yourAnswer || t("similar.blank")}
            </span>
          </p>
          <p>
            <span className="font-bold uppercase tracking-wider text-[#676256]">{t("similar.answer")} </span>
            <span className="font-bold text-[#5D7052]">{result?.correctAnswer}</span>
          </p>
        </div>
        {!accepted && result?.explanation ? (
          <div className="mt-3">
            <ExplanationCard
              qLabel={t("similar.qShort", { number: entry.source.questionNumber })}
              status="incorrect"
              statusLabel={t("similar.needsWork")}
              answerLabel={`${t("similar.answer")}:`}
              correctAnswer={result.correctAnswer}
              yourLabel={`${t("similar.youWrote")}:`}
              yourAnswer={yourAnswer || t("similar.blank")}
              whyLabel={t("why")}
              explanation={result.explanation}
            />
          </div>
        ) : null}
      </article>
    );
  };

  return (
    <div className="app-card mt-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-2">{t("similar.correctionReview")}</p>
          <h3 className="font-display text-3xl text-[#2C2C24]">{t("similar.whatChanged")}</h3>
        </div>
        <span className="rounded-full bg-[#5D7052]/10 px-4 py-1.5 text-sm font-bold text-[#5D7052]">
          {t("similar.scoreCorrect", { score, max: maxScore })}
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl border border-[#5D7052]/20 bg-[#5D7052]/5 p-4">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#5D7052]">
            {t("similar.correctGroup", { count: correct.length })}
          </p>
          {correct.length === 0 ? (
            <p className="text-sm text-[#676256]">{t("similar.noneRound")}</p>
          ) : (
            <div className="space-y-3">{correct.map((entry) => renderRow(entry, true))}</div>
          )}
        </section>

        <section className="rounded-3xl border border-[#A85448]/20 bg-[#A85448]/5 p-4">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#A85448]">
            {t("similar.needsWorkGroup", { count: mistakes.length })}
          </p>
          {mistakes.length === 0 ? (
            <p className="text-sm text-[#676256]">{t("similar.perfectSet")}</p>
          ) : (
            <div className="space-y-3">{mistakes.map((entry) => renderRow(entry, false))}</div>
          )}
        </section>
      </div>
    </div>
  );
}

type Phase =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; drills: SimilarDrillSetItem[] }
  | { kind: "grading"; drills: SimilarDrillSetItem[] }
  | {
      kind: "graded";
      drills: SimilarDrillSetItem[];
      results: Record<string, SimilarDrillSetResult>;
      score: number;
      maxScore: number;
    };

export function SimilarMistakePracticeSession({
  mistakes,
  title,
  description,
  onOpenDrillSets,
  onOpenMistakes,
}: SimilarMistakePracticeSessionProps) {
  const t = useTranslations("mistakes");
  const refs = useMemo(
    () =>
      mistakes.map((mistake) => ({
        attemptId: mistake.attemptId,
        itemKey: mistake.itemKey,
      })),
    [mistakes],
  );

  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const loadDrills = useCallback(async () => {
    if (refs.length === 0) {
      setPhase({ kind: "error", message: t("similar.noneSelected") });
      return;
    }
    setPhase({ kind: "loading" });
    setAnswers({});
    const result = await generateSimilarDrillSetAction({ items: refs });
    if ("error" in result) {
      setPhase({ kind: "error", message: result.error });
      return;
    }
    setPhase({ kind: "ready", drills: result.drills });
  }, [refs, t]);

  const redoSame = () => {
    if (phase.kind !== "graded") return;
    setAnswers({});
    setPhase({ kind: "ready", drills: phase.drills });
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    void loadDrills();
  }, [loadDrills]);

  const drills = phase.kind === "loading" || phase.kind === "error" ? [] : phase.drills;
  const answeredCount = drills.filter((entry) => (answers[refKey(entry.ref)] ?? "").trim().length > 0).length;
  const progressPercent = drills.length > 0 ? Math.round((answeredCount / drills.length) * 100) : 0;
  const gradeButtonLabel =
    phase.kind === "grading"
      ? t("session.checking")
      : drills.length > 0 && answeredCount > 0 && answeredCount < drills.length
        ? t("similar.gradeAnswered", { count: answeredCount })
        : t("session.gradeDrill");

  const grade = async () => {
    if (phase.kind !== "ready") return;
    const answeredDrills = phase.drills.filter(
      (entry) => (answers[refKey(entry.ref)] ?? "").trim().length > 0,
    );
    if (answeredDrills.length === 0) return;

    setPhase({ kind: "grading", drills: phase.drills });
    const payload = answeredDrills.map((entry) => ({
      attemptId: entry.ref.attemptId,
      itemKey: entry.ref.itemKey,
      drill: entry.drill,
      answer: (answers[refKey(entry.ref)] ?? "").trim(),
    }));
    const response = await submitSimilarDrillSetAction({ items: payload });
    if ("error" in response) {
      setPhase({ kind: "error", message: response.error });
      return;
    }
    const indexed: Record<string, SimilarDrillSetResult> = {};
    for (const entry of response.results) {
      indexed[refKey(entry.ref)] = entry;
    }
    setPhase({
      kind: "graded",
      drills: phase.drills,
      results: indexed,
      score: response.score,
      maxScore: response.maxScore,
    });
  };

  if (mistakes.length === 0) {
    return (
      <div className="mx-auto w-full max-w-4xl app-card text-center">
        <p className="eyebrow mb-3">{t("similar.title")}</p>
        <h2 className="font-display text-3xl text-[#2C2C24]">{t("similar.noneAvailable")}</h2>
        {onOpenMistakes ? (
          <Button type="button" className="mt-6" onClick={onOpenMistakes}>
            {t("similar.backToMistakes")}
          </Button>
        ) : (
          <Link href="/dashboard/mistakes">
            <Button className="mt-6">{t("similar.backToMistakes")}</Button>
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
      <div className="app-card mb-5">
        <p className="eyebrow mb-2">{t("similar.title")}</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl text-[#2C2C24]">{title}</h2>
            {description ? <p className="mt-1 text-sm text-[#676256]">{description}</p> : null}
          </div>
          <span className="rounded-full bg-[#5D7052]/10 px-4 py-1.5 text-xs font-bold text-[#5D7052]">
            {t("similar.freshCount", { count: mistakes.length })}
          </span>
        </div>
        {drills.length > 0 ? (
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-widest text-[#676256]">
              <span>{t("session.answered")}</span>
              <span>
                {answeredCount} / {drills.length}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#DED8CF]/70">
              <div
                className="h-full rounded-full bg-[#5D7052] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        ) : null}
      </div>

      {phase.kind === "graded" ? (
        <ScoreSummary score={phase.score} maxScore={phase.maxScore} />
      ) : null}

      {phase.kind === "loading" ? (
        <div className="app-card text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center">
            <span className="relative inline-flex h-14 w-14">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5D7052]/40 opacity-75" />
              <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#5D7052] text-white shadow-soft">
                <HugeiconsIcon icon={Loading03Icon} className="h-6 w-6 animate-spin" strokeWidth={2} aria-hidden />
              </span>
            </span>
          </div>
          <p className="eyebrow mb-2">{t("similar.generating")}</p>
          <p className="mb-6 text-[#676256]">
            {t("similar.generatingBody")}
          </p>
          <div className="space-y-3">
            {mistakes.map((mistake) => (
              <div
                key={`${mistake.attemptId}::${mistake.itemKey}`}
                className="flex items-center gap-3 rounded-2xl border border-dashed border-[#DED8CF] bg-white/60 p-4 text-left"
              >
                <span className="h-3 w-3 animate-pulse rounded-full bg-[#5D7052]/40" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-2/3 animate-pulse rounded-full bg-[#DED8CF]/80" />
                  <div className="h-3 w-1/3 animate-pulse rounded-full bg-[#DED8CF]/60" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {phase.kind === "grading" ? (
        <div className="app-card text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#5D7052]/10">
            <HugeiconsIcon icon={Loading03Icon} className="h-6 w-6 animate-spin text-[#5D7052]" strokeWidth={2} aria-hidden />
          </div>
          <p className="eyebrow mb-1">{t("similar.grading")}</p>
          <p className="text-[#676256]">{t("similar.gradingBody")}</p>
        </div>
      ) : null}

      {phase.kind === "error" ? (
        <div className="app-card border border-[#A85448]/30 bg-[#A85448]/5">
          <p className="mb-4 text-sm font-bold text-[#A85448]">{phase.message}</p>
          <Button type="button" onClick={loadDrills}>
            {t("miniDrill.tryAgain")}
          </Button>
        </div>
      ) : null}


      {phase.kind === "ready" || phase.kind === "grading" || phase.kind === "graded" ? (
        <div className="space-y-5">
          {phase.drills.map((entry, index) => {
            const key = refKey(entry.ref);
            const value = answers[key] ?? "";
            const result = phase.kind === "graded" ? phase.results[key] : undefined;
            const disabled = phase.kind !== "ready";

            return (
              <section key={key} className="app-card">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow mb-2">
                      {entry.source.exam} - {entry.source.partName} - {t("similar.qShort", { number: entry.source.questionNumber })}
                    </p>
                    <h3 className="font-display text-2xl text-[#2C2C24]">
                      {renderPromptWithBlanks(entry.drill.prompt)}
                    </h3>
                    <p className="mt-1 text-sm text-[#676256]">
                      {t("similar.basedOn", { title: entry.source.title })}
                    </p>
                  </div>
                  {result ? (
                    <span className={result.accepted ? "status-pass" : "status-fail"}>
                      {result.accepted ? t("session.correct") : t("session.stillWrong")}
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#E6DCCD] px-3 py-1 text-xs font-bold text-[#4A4A40]">
                      {index + 1} / {phase.drills.length}
                    </span>
                  )}
                </div>

                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#5D7052]/10 px-3 py-1 text-xs font-bold text-[#5D7052]">
                    {entry.drill.skillLabel}
                  </span>
                </div>

                {entry.drill.context ? (
                  <p className="passage-text mb-4 whitespace-pre-wrap text-base">
                    {renderPassageWithBlanks(entry.drill.context)}
                  </p>
                ) : null}

                {entry.drill.kind === "choice" && entry.drill.choices?.length ? (
                  <div className="mb-4 grid gap-2">
                    {entry.drill.choices.map((choice) => {
                      const picked = value === choice;
                      const correct = result && choice === result.correctAnswer;
                      const wrongPick = result && picked && !result.accepted && !correct;
                      return (
                        <label
                          key={choice}
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm",
                            !result && "border-[#DED8CF] bg-white/80 hover:bg-white",
                            correct && "border-[#5D7052] bg-[#5D7052]/10",
                            wrongPick && "border-[#A85448] bg-[#A85448]/10",
                            result && !correct && !wrongPick && "border-[#DED8CF] bg-white/40 opacity-70",
                          )}
                        >
                          <input
                            className="option-radio"
                            type="radio"
                            name={key}
                            checked={picked}
                            disabled={disabled}
                            onChange={() => setAnswers((prev) => ({ ...prev, [key]: choice }))}
                          />
                          <span className="flex-1 text-[#4A4A40]">{choice}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    className="answer-input mb-4"
                    value={value}
                    disabled={disabled}
                    placeholder={t("session.typeAnswer")}
                    spellCheck={false}
                    onChange={(event) =>
                      setAnswers((prev) => ({ ...prev, [key]: event.target.value }))
                    }
                    style={{ width: "min(100%, 420px)" }}
                  />
                )}

                {result ? (
                  <div className="mt-4">
                    <ExplanationCard
                      qLabel={t("similar.qShort", { number: entry.source.questionNumber })}
                      status={result.accepted ? "correct" : "incorrect"}
                      statusLabel={result.accepted ? t("session.correct") : t("session.stillWrong")}
                      answerLabel={`${t("similar.answer")}:`}
                      correctAnswer={result.correctAnswer}
                      yourLabel={`${t("similar.youWrote")}:`}
                      yourAnswer={
                        !result.accepted && value.trim()
                          ? value.trim()
                          : undefined
                      }
                      whyLabel={t("why")}
                      explanation={result.explanation}
                    />
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : null}

      {phase.kind === "graded" ? (
        <CorrectionReview
          drills={phase.drills}
          results={phase.results}
          answers={answers}
          score={phase.score}
          maxScore={phase.maxScore}
        />
      ) : null}

      {phase.kind === "ready" || phase.kind === "grading" ? (
        <div className="sticky bottom-4 mt-8 rounded-[2rem] border border-[#DED8CF] bg-[#FFFCF4]/95 p-3 shadow-soft backdrop-blur">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-2 text-sm font-bold text-[#4A4A40]">
            <span>
              {t("session.answeredOf", { answered: answeredCount, total: drills.length })}
            </span>
          </div>
          <div className="mb-3 h-2 overflow-hidden rounded-full bg-[#DED8CF]/70">
            <div
              className="h-full rounded-full bg-[#5D7052] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {onOpenDrillSets ? (
                <Button type="button" variant="ghost" size="sm" onClick={onOpenDrillSets}>
                  &larr; {t("tab.drill")}
                </Button>
              ) : (
                <Link href="/dashboard/mistakes?mode=drill">
                  <Button type="button" variant="ghost" size="sm">
                    &larr; {t("tab.drill")}
                  </Button>
                </Link>
              )}
              {onOpenMistakes ? (
                <Button type="button" variant="ghost" size="sm" onClick={onOpenMistakes}>
                  &larr; {t("title")}
                </Button>
              ) : (
                <Link href="/dashboard/mistakes">
                  <Button type="button" variant="ghost" size="sm">
                    &larr; {t("title")}
                  </Button>
                </Link>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Link href="/practice">
                <Button type="button" variant="outline" size="sm">
                  {t("session.practiceElse")}
                </Button>
              </Link>
              <button
                type="button"
                className="submit-btn"
                disabled={phase.kind !== "ready" || answeredCount === 0}
                onClick={grade}
              >
                {gradeButtonLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {phase.kind === "graded" ? (
        <div className="app-card mt-8">
          <p className="eyebrow mb-3">{t("similar.whatNext")}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Link href="/practice" className="block">
              <Button type="button" variant="outline" className="w-full">
                {t("similar.doAnother")}
              </Button>
            </Link>
            <Button type="button" variant="outline" className="w-full" onClick={redoSame}>
              {t("similar.redoThis")}
            </Button>
            <Button type="button" className="w-full" onClick={loadDrills}>
              {t("similar.createSimilar")}
            </Button>
          </div>
          <div className="mt-4 text-center">
            {onOpenDrillSets ? (
              <Button type="button" variant="ghost" size="sm" onClick={onOpenDrillSets}>
                {t("similar.backToDrillSets")}
              </Button>
            ) : (
              <Link href="/dashboard/mistakes?mode=drill">
                <Button type="button" variant="ghost" size="sm">
                  {t("similar.backToDrillSets")}
                </Button>
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
