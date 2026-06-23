"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ExerciseProps } from "@/components/exercises/shared";
import { WritingBrief } from "@/components/exercises/WritingBrief";
import { IntegratedSourcePanel } from "@/components/exercises/IntegratedSourcePanel";
import { useWordCount, wordCountClasses } from "@/components/exercises/useWordCount";
import {
  WRITING_GENRE_LABEL,
  writingExamSpec,
  writingMinimumWords,
  writingWordTarget,
  type WritingPartId,
} from "@/lib/exercises/writing";
import {
  writingPart1Zod,
  writingPart2Zod,
  type WritingExercise,
} from "@/lib/exercises/types";

function parseWriting(props: ExerciseProps): WritingExercise | null {
  const exercise = props.exercise;
  if (exercise.type === "writing_part1") return writingPart1Zod.parse(exercise);
  if (exercise.type === "writing_part2") return writingPart2Zod.parse(exercise);
  return null;
}

export function Writing(props: ExerciseProps) {
  const t = useTranslations("practice.writing");
  const tg = useTranslations("practice.genres");
  const tp = useTranslations("parts");
  const exercise = parseWriting(props);
  const initial = (props.initialAnswers?.essay ?? "") as string;
  const [essay, setEssay] = useState<string>(initial);
  const fallbackRange: [number, number] = [1, 1];
  const wordState = useWordCount(essay, exercise?.wordRange ?? fallbackRange);

  if (!exercise) return <p className="text-[#A85448]">{t("unsupported")}</p>;

  const partKey: WritingPartId = exercise.type;
  const spec = writingExamSpec(exercise.exam, partKey);
  const genreLabel = tg(exercise.genre);
  const minimumWords = writingMinimumWords(exercise.exam, partKey);
  const submitting = Boolean(props.submitting);
  const tooShort = wordState.words < minimumWords;
  const targetLabel = writingWordTarget(exercise.exam, partKey);

  const handleSubmit = () => {
    if (!props.onSubmit || tooShort) return;
    props.onSubmit({ essay });
  };

  return (
    <>
      <div className="part-header">
        <span className="part-header__label">{tp(`${partKey}.heading`)}</span>
        <span className="part-header__title">{exercise.title}</span>
        <span className="part-header__marks">
          {genreLabel} - {targetLabel}
        </span>
      </div>
      <div className="instructions-box">
        {/* spec.promptInstruction is exam-spec English copy from the writing lib. */}
        <strong>{t("task")}</strong> {spec.promptInstruction}
      </div>

      <div className="paper-body">
        <div className="space-y-8">
          <section>
            <p className="eyebrow mb-3">{t("brief")}</p>
            {exercise.type === "writing_part1" && exercise.integratedSource ? (
              <IntegratedSourcePanel exercise={exercise} source={exercise.integratedSource} />
            ) : (
              <WritingBrief exercise={exercise} />
            )}
          </section>

          <section className="flex flex-col gap-3 border-t border-dashed border-[#DED8CF] pt-8">
            {props.mode === "active" ? (
              <>
                <div className="flex items-center justify-between">
                  <p className="eyebrow">{t("yourResponse")}</p>
                  <span
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${wordCountClasses(
                      wordState.tone,
                    )}`}
                    aria-live="polite"
                  >
                    {wordState.words} / {targetLabel}
                  </span>
                </div>
                <textarea
                  value={essay}
                  onChange={(event) => setEssay(event.target.value)}
                  onKeyDown={(event) => {
                    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                      event.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder={
                    partKey === "writing_part1"
                      ? t("placeholderPart1")
                      : t("placeholderPart2")
                  }
                  disabled={submitting}
                  spellCheck
                  className="min-h-[380px] w-full rounded-[1.5rem] border border-[#DED8CF] bg-white/70 px-5 py-4 font-display text-base leading-relaxed text-[#2C2C24] outline-none transition-all duration-200 focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/25 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDFCF8] disabled:opacity-60"
                />
                <div className="flex flex-wrap items-center justify-center gap-4 text-center">
                  <p className="text-xs text-[#78786C]">
                    {t("pressToSubmit")}{" "}
                    <kbd className="rounded bg-[#E6DCCD] px-1.5 py-0.5 font-mono text-[10px] text-[#2C2C24]">
                      {t("ctrlEnter")}
                    </kbd>{" "}
                    {t("toSubmit")}
                  </p>
                  <button
                    type="button"
                    className="submit-btn"
                    onClick={handleSubmit}
                    disabled={submitting || tooShort}
                  >
                    {submitting
                      ? t("marking")
                      : tooShort
                        ? t("writeAtLeast", { min: minimumWords })
                        : t("submitForFeedback")}
                    {!submitting && !tooShort ? (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    ) : null}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="eyebrow">{t("yourResponseReadOnly")}</p>
                  <span
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${wordCountClasses(
                      wordState.tone,
                    )}`}
                  >
                    {wordState.words} / {targetLabel}
                  </span>
                </div>
                <article
                  className="passage-text rounded-[1.5rem] border border-[#DED8CF]/60 bg-[#FDFCF8] p-5"
                  style={{ fontSize: "1.02rem", lineHeight: 1.85, whiteSpace: "pre-wrap" }}
                >
                  {/* initial is the learner's own essay text — rendered verbatim (R6). */}
                  {initial.trim().length > 0 ? initial : t("noResponse")}
                </article>
                <p className="text-xs text-[#78786C]">{t("reviewHint")}</p>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
