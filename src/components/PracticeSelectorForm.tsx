"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ChevronLeftIcon from "@hugeicons/core-free-icons/ChevronLeftIcon";
import ChevronRightIcon from "@hugeicons/core-free-icons/ChevronRightIcon";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import type { Exam } from "@/lib/exercises/types";
import { EXAM_REGISTRY } from "@/lib/exams/registry";
import { EXAM_FAMILIES, catalogPartsForExam, type PartGroupKey } from "@/lib/exams/partCatalog";
import {
  isWritingPart,
  writingAllowedGenres,
  writingExamSpec,
  writingWordTarget,
  type WritingGenre,
  type WritingPartId,
} from "@/lib/exercises/writing";

// Cambridge-style papers: Reading and Use of English share one paper, then
// Writing, Listening, and Speaking. Each paper renders only its supported parts,
// so a Writing-only exam (IELTS) shows just the Writing paper.
const PAPERS: { labelKey: string; groups: PartGroupKey[] }[] = [
  { labelKey: "selector.paperReadingUoe", groups: ["useOfEnglish", "reading"] },
  { labelKey: "groups.writing", groups: ["writing"] },
  { labelKey: "groups.listening", groups: ["listening"] },
  { labelKey: "groups.speaking", groups: ["speaking"] },
];

function ChevronRight() {
  return <HugeiconsIcon icon={ChevronRightIcon} size={18} strokeWidth={2} aria-hidden />;
}

export function PracticeSelectorForm({ initialExam }: { initialExam?: Exam }) {
  const router = useRouter();
  const t = useTranslations("practice");
  const [step, setStep] = useState<"exam" | "parts">(initialExam ? "parts" : "exam");
  const [exam, setExam] = useState<Exam>(initialExam ?? "FCE");
  const [part, setPart] = useState<string>(
    initialExam ? (EXAM_REGISTRY[initialExam].supportedParts[0] ?? "part1") : "part1",
  );
  const [genre, setGenre] = useState<WritingGenre | null>(null);

  const partOptions = useMemo(
    () =>
      catalogPartsForExam(exam).map((option) => {
        const name = t(`partNames.${option.nameKey}`);
        if (!isWritingPart(option.id)) return { ...option, name };
        // Writing part NAMES are CEFR-specific and come from the exam spec
        // (English exam terminology) — kept as-is per R6. Generic chrome stays t().
        const spec = writingExamSpec(exam, option.id);
        return { ...option, label: spec.selectorLabel, name: spec.selectorName };
      }),
    [exam, t],
  );
  const selectedPart = partOptions.find((option) => option.id === part);
  const writingPart = isWritingPart(part) ? (part as WritingPartId) : null;
  const writingGenres = useMemo(
    () => (writingPart ? writingAllowedGenres(exam, writingPart) : []),
    [exam, writingPart],
  );
  const fixedGenre = writingPart ? writingExamSpec(exam, writingPart).fixedGenre : undefined;
  const defaultGenre = fixedGenre ?? writingGenres[0] ?? null;
  const wordTarget = writingPart ? writingWordTarget(exam, writingPart) : null;

  // Picking an exam advances to the parts step and selects that exam's first
  // supported part, so the parts view never opens on a stale selection.
  const chooseExam = (id: Exam) => {
    setExam(id);
    const first = EXAM_REGISTRY[id].supportedParts[0];
    if (first) setPart(first);
    setStep("parts");
    scrollToTop();
  };

  // Switching between the "exam" and "parts" views swaps the whole picker's
  // content without a route change (no pathname change means ScrollTopOnNav
  // never fires), so the browser keeps whatever scroll offset the user was at
  // when they clicked. Picking an exam low in the list (exam families run
  // long — Cambridge/IELTS/DELE/DELF/Goethe) leaves the "parts" view — always
  // shorter than the full exam catalog — with a scroll position beyond its
  // new max height, which the browser clamps to the bottom. Jump to the top
  // instantly: a smooth scroll here starts after the clamp, so the user first
  // sees the bottom of the new view and then watches it crawl upward.
  const scrollToTop = () => {
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  };

  // Keep genre valid when the user switches level or part.
  useEffect(() => {
    if (writingPart) {
      setGenre((current) => (current && writingGenres.includes(current) ? current : defaultGenre));
    } else {
      setGenre(null);
    }
  }, [writingPart, writingGenres, defaultGenre]);

  const canBegin = Boolean(selectedPart) && (!writingPart || genre !== null);

  const begin = () => {
    if (!canBegin || !selectedPart) return;
    if (writingPart && genre) {
      router.push(`/practice/${exam}/${writingPart}?genre=${genre}`);
      return;
    }
    router.push(`/practice/${exam}/${part}`);
  };

  const examMeta = EXAM_REGISTRY[exam].display;
  const visiblePapers = PAPERS.map((paper) => ({
    ...paper,
    options: partOptions.filter((option) => paper.groups.includes(option.group)),
  })).filter((paper) => paper.options.length > 0);

  return (
    <Section maxWidth="2xl" spacing="sm" data-tour="practice-selector">
      {/* The Section above spans the whole exam/part picker (spotlighted in
          full) — but it can run well past the viewport, so the tour anchors
          its tooltip to this small header instead (see spotlightTarget in
          the registry: it dims/frames the full Section while the tooltip
          attaches near this fixed-height block). */}
      <div data-tour="practice-selector-heading">
        <p className="eyebrow mb-3">{t("selector.eyebrow")}</p>
        <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-3">
          {t("selector.heading")}
        </h1>
        <p className="lede mb-12">{t("selector.lede")}</p>
      </div>

      {step === "exam" ? (
        <div className="space-y-12">
          {EXAM_FAMILIES.map((family) => (
            <div key={family.labelKey}>
              <p className="eyebrow mb-4">{t(family.labelKey)}</p>
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 max-md:!grid-flow-col max-md:auto-cols-[76%] max-md:overflow-x-auto max-md:no-scrollbar max-md:snap-x max-md:snap-mandatory max-md:-mx-4 max-md:px-4 max-md:pb-2 max-md:scroll-px-4">
                {family.exams.map((id, index) => {
                  const meta = EXAM_REGISTRY[id].display;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => chooseExam(id)}
                      className="text-left transition-all duration-300 ease-organic hover:-translate-y-1 max-md:snap-center"
                    >
                      <Card
                        shapeIndex={index + 1}
                        className="relative h-full border-[#DED8CF]/60 hover:border-[#5D7052]/60 hover:shadow-lift"
                      >
                        <div className="flex h-full flex-col justify-between gap-4">
                          <div>
                            <p className="font-display text-3xl font-bold text-[#2C2C24]">
                              {meta.title}
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#8F5E35]">
                              {meta.subtitle}
                            </p>
                            <p className="mt-3 text-sm text-[#676256]">
                              {t(`exams.${meta.blurbKey}.blurb`)}
                            </p>
                          </div>
                          <span className="flex items-center gap-2 text-sm font-bold text-[#5D7052]">
                            {t("selector.choosePart")}
                            <ChevronRight />
                          </span>
                        </div>
                      </Card>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-[#DED8CF]/60 bg-white/70 px-6 py-4 shadow-soft">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-3xl font-bold text-[#2C2C24]">{examMeta.title}</span>
              <span className="text-sm font-semibold text-[#8F5E35]">{examMeta.subtitle}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep("exam");
                scrollToTop();
              }}
              className="flex items-center gap-2 rounded-full border border-[#DED8CF] px-4 py-2 text-sm font-bold text-[#4A4A40] transition-colors hover:border-[#5D7052]/60 hover:text-[#5D7052]"
            >
              <HugeiconsIcon icon={ChevronLeftIcon} size={16} strokeWidth={2} aria-hidden />
              {t("selector.changeExam")}
            </button>
          </div>

          <div>
            <p className="eyebrow mb-6">{t("selector.choosePart")}</p>
            <div className="space-y-8">
              {visiblePapers.map((paper) => (
                <div key={paper.labelKey}>
                  <p className="font-display text-xl text-[#4A4A40] mb-4">{t(paper.labelKey)}</p>
                  <div className="grid gap-4 md:grid-cols-2">
                    {paper.options.map((option) => {
                      const selected = part === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setPart(option.id)}
                          className={`flex items-center gap-4 rounded-full border px-5 py-4 text-left transition-all duration-300 ease-organic ${
                            selected
                              ? "border-[#5D7052] bg-[#5D7052]/5 shadow-soft scale-[1.01]"
                              : "border-[#DED8CF]/60 bg-white/60 hover:border-[#5D7052]/50 hover:-translate-y-0.5"
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                              selected ? "bg-[#5D7052] text-[#F3F4F1]" : "bg-[#E6DCCD] text-[#4A4A40]"
                            }`}
                          >
                            {option.label.match(/\d+$/)?.[0] ?? option.label}
                          </span>
                          <span className="flex-1">
                            <span className="block text-xs uppercase tracking-widest font-bold text-[#8F5E35]">
                              {option.label}
                            </span>
                            <span className="block font-display text-lg text-[#2C2C24]">
                              {option.name}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {writingPart ? (
            <div>
              <p className="eyebrow mb-4">{t("selector.genreLabel")}</p>
              {writingGenres.length <= 1 ? (
                <Card shapeIndex={2} className="flex flex-wrap items-baseline gap-3">
                  <span className="px-4 py-2 rounded-full bg-[#5D7052] text-[#F3F4F1] text-xs font-bold uppercase tracking-widest">
                    {writingPart === "writing_part1"
                      ? t("selector.compulsory")
                      : t("selector.fixedTaskType")}
                  </span>
                  <span className="font-display text-2xl text-[#2C2C24]">
                    {genre ? t(`genres.${genre}`) : t("selector.writingFallback")}
                  </span>
                  {wordTarget ? (
                    <span className="ml-auto text-sm text-[#676256]">{wordTarget}</span>
                  ) : null}
                </Card>
              ) : (
                <>
                  <p className="text-sm text-[#676256] mb-4">{t("selector.genrePick")}</p>
                  <div className="flex flex-wrap gap-3">
                    {writingGenres.map((g) => {
                      const selected = genre === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGenre(g)}
                          className={`rounded-full border px-5 py-3 text-sm font-bold transition-all duration-200 ease-organic ${
                            selected
                              ? "border-[#5D7052] bg-[#5D7052] text-[#F3F4F1] shadow-soft scale-[1.02]"
                              : "border-[#DED8CF]/70 bg-white/60 text-[#4A4A40] hover:border-[#5D7052]/50 hover:-translate-y-0.5"
                          }`}
                        >
                          {t(`genres.${g}`)}
                        </button>
                      );
                    })}
                  </div>
                  {wordTarget ? (
                    <p className="mt-4 text-xs text-[#676256]">
                      {t("selector.targetWordRange")}{" "}
                      <span className="font-bold text-[#2C2C24]">{wordTarget}</span>
                    </p>
                  ) : null}
                </>
              )}
            </div>
          ) : null}

          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-4 z-30">
            <Card
              shapeIndex={0}
              className="flex flex-wrap items-center justify-between gap-4 bg-white/85 backdrop-blur-md px-6 py-5"
            >
              <p className="text-sm text-[#676256]">
                <span className="font-bold text-[#2C2C24]">{examMeta.title}</span> -{" "}
                {selectedPart?.label} -{" "}
                <span className="font-display italic">{selectedPart?.name}</span>
                {writingPart && genre ? (
                  <>
                    {" - "}
                    <span className="font-bold text-[#5D7052]">{t(`genres.${genre}`)}</span>
                  </>
                ) : null}
              </p>
              <Button onClick={begin} size="lg" disabled={!canBegin}>
                {t("selector.beginPaper")}
                <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} aria-hidden />
              </Button>
            </Card>
          </div>
        </div>
      )}
    </Section>
  );
}
