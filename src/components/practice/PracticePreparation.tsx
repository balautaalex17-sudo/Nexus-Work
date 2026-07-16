"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export type PreparationKind = "reading" | "writing" | "listening" | "speaking" | "generic";

interface PracticePreparationProps {
  examLabel: string;
  paperLabel: string;
  title: string;
  kind: PreparationKind;
  questionCount?: number;
}

interface PracticeGenerationFailureProps {
  examLabel: string;
  partName: string;
  eyebrow: string;
  heading: string;
  error: string;
  hint: string;
  retryHref: string;
  retryLabel: string;
  backHref: string;
  backLabel: string;
}

type PreparationStage = "initial" | "checking" | "long";

export function PreparationStatusGlyph({ failed = false }: { failed?: boolean }) {
  return (
    <span
      className={cn("practice-preparation__status-glyph", failed && "is-failed")}
      aria-hidden="true"
    >
      <span />
      <span />
      <span />
    </span>
  );
}

function ExercisePaperPreview({
  paperLabel,
  paperMeta,
  kind,
  questionCount,
}: {
  paperLabel: string;
  paperMeta: string;
  kind: PreparationKind;
  questionCount: number;
}) {
  const previewRowCount = Math.min(Math.max(questionCount, 4), 6);
  const linePatterns = [
    ["line-long", "line-short"],
    ["line-medium", "line-medium"],
    ["line-short", "line-long"],
    ["line-long", "line-medium"],
    ["line-medium", "line-short"],
    ["line-short", "line-medium"],
  ];

  return (
    <div className="practice-preparation__paper" aria-hidden="true">
      <div className="practice-preparation__paper-header">
        <span className="practice-preparation__paper-part">{paperLabel}</span>
        <span className="practice-preparation__skeleton practice-preparation__skeleton--title" />
        <span className="practice-preparation__paper-exam">{paperMeta}</span>
      </div>

      <div className="practice-preparation__instructions">
        <span className="practice-preparation__skeleton practice-preparation__skeleton--label" />
        <span className="practice-preparation__skeleton practice-preparation__skeleton--instruction" />
      </div>

      <div className={cn("practice-preparation__paper-body", `is-${kind}`)}>
        {kind === "listening" ? (
          <div className="practice-preparation__audio">
            <span className="practice-preparation__audio-button" />
            <span className="practice-preparation__audio-track" />
            <span className="practice-preparation__audio-time" />
          </div>
        ) : null}

        {kind === "speaking" ? (
          <div className="practice-preparation__speaking-prompt">
            <span className="practice-preparation__skeleton practice-preparation__skeleton--prompt" />
            <span className="practice-preparation__skeleton practice-preparation__skeleton--prompt-short" />
          </div>
        ) : null}

        {kind === "writing" ? (
          <>
            <div className="practice-preparation__writing-prompt">
              <span className="practice-preparation__skeleton practice-preparation__skeleton--line-long" />
              <span className="practice-preparation__skeleton practice-preparation__skeleton--line-medium" />
              <span className="practice-preparation__skeleton practice-preparation__skeleton--line-short" />
            </div>
            <div className="practice-preparation__writing-area">
              <span />
              <span />
              <span />
              <span />
            </div>
          </>
        ) : (
          <div className="practice-preparation__passage">
            {Array.from({ length: previewRowCount }, (_, index) => {
              const [before, after] = linePatterns[index];
              return (
                <p key={index}>
                  <span className={`practice-preparation__skeleton practice-preparation__skeleton--${before}`} />
                  <span className="practice-preparation__answer-gap" />
                  <span className={`practice-preparation__skeleton practice-preparation__skeleton--${after}`} />
                </p>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function PracticePreparation({
  examLabel,
  paperLabel,
  title,
  kind,
  questionCount = 0,
}: PracticePreparationProps) {
  const t = useTranslations("errors.loading.practice");
  const [stage, setStage] = useState<PreparationStage>("initial");
  const paperMeta =
    kind === "writing" || kind === "speaking"
      ? t("preview.task")
      : t("preview.questions", { count: questionCount });

  useEffect(() => {
    const checkingTimer = window.setTimeout(() => setStage("checking"), 6500);
    const longTimer = window.setTimeout(() => setStage("long"), 16000);
    return () => {
      window.clearTimeout(checkingTimer);
      window.clearTimeout(longTimer);
    };
  }, []);

  return (
    <section
      className="practice-preparation"
      aria-labelledby="practice-preparation-title"
      aria-busy="true"
    >
      <div className="practice-preparation__summary">
        <div className="practice-preparation__heading">
          <p className="practice-preparation__context">{examLabel}</p>
          <h1 id="practice-preparation-title">{title}</h1>
        </div>

        <div className="practice-preparation__status" role="status" aria-live="polite" aria-atomic="true">
          <PreparationStatusGlyph />
          <div>
            <p key={stage} className="practice-preparation__status-copy practice-preparation__status-update">
              {t(`status.${stage}`)}
            </p>
            <p className="practice-preparation__next">
              {t(`next.${kind}`, { count: questionCount })}
            </p>
          </div>
        </div>
      </div>

      <ExercisePaperPreview
        paperLabel={paperLabel}
        paperMeta={paperMeta}
        kind={kind}
        questionCount={questionCount}
      />
    </section>
  );
}

export function PracticeGenerationFailure({
  examLabel,
  partName,
  eyebrow,
  heading,
  error,
  hint,
  retryHref,
  retryLabel,
  backHref,
  backLabel,
}: PracticeGenerationFailureProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="practice-preparation practice-preparation--failed" aria-labelledby="practice-failure-title">
      <div className="practice-preparation__summary" role="alert">
        <div className="practice-preparation__heading">
          <p className="practice-preparation__context">{examLabel} · {partName}</p>
          <h1 id="practice-failure-title" ref={headingRef} tabIndex={-1}>
            {heading}
          </h1>
        </div>

        <div className="practice-preparation__status">
          <PreparationStatusGlyph failed />
          <div>
            <p className="practice-preparation__status-copy">{eyebrow}</p>
            <p className="practice-preparation__next">{hint}</p>
          </div>
        </div>
      </div>

      <div className="practice-preparation__failure-body">
        <p className="practice-preparation__failure-message">{error}</p>
        <div className="practice-preparation__actions">
          <Link className="practice-preparation__action is-secondary" href={backHref}>
            {backLabel}
          </Link>
          <Link className="practice-preparation__action is-primary" href={retryHref}>
            {retryLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
