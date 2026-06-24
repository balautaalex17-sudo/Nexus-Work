"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import type { Exam, PartId } from "@/lib/exercises/types";
import {
  EXAM_ORDER,
  EXAM_REGISTRY,
  examLanguage,
  examScale,
  examSupportsPart,
} from "@/lib/exams/registry";
import {
  isWritingPart,
  writingAllowedGenres,
  writingExamSpec,
  writingWordTarget,
  type WritingGenre,
  type WritingPartId,
} from "@/lib/exercises/writing";

type GroupKey = "useOfEnglish" | "reading" | "writing" | "listening" | "speaking";

interface PartOption {
  id: string;
  label: string;
  // `name`/`nameKey`: nameKey indexes practice.partNames; writing parts override
  // `name` at render time from the exam spec (CEFR-specific), so it stays nullable.
  name?: string;
  nameKey: string;
  group: GroupKey;
}

const PART_OPTIONS: PartOption[] = [
  { id: "part1", label: "Part 1", nameKey: "part1", group: "useOfEnglish" },
  { id: "part2", label: "Part 2", nameKey: "part2", group: "useOfEnglish" },
  { id: "part3", label: "Part 3", nameKey: "part3", group: "useOfEnglish" },
  { id: "part4", label: "Part 4", nameKey: "part4", group: "useOfEnglish" },
  { id: "part5", label: "Part 5", nameKey: "part5", group: "reading" },
  { id: "part6", label: "Part 6", nameKey: "part6", group: "reading" },
  { id: "part7", label: "Part 7", nameKey: "part7", group: "reading" },
  // IELTS Reading task types (each a standalone practice item under the Reading paper).
  { id: "ielts_reading_tfng", label: "Part 1", nameKey: "ielts_reading_tfng", group: "reading" },
  { id: "ielts_reading_headings", label: "Part 2", nameKey: "ielts_reading_headings", group: "reading" },
  { id: "ielts_reading_completion", label: "Part 3", nameKey: "ielts_reading_completion", group: "reading" },
  // DELE Reading task types (each a standalone practice item under the Reading paper).
  { id: "dele_reading_matching", label: "Part 1", nameKey: "dele_reading_matching", group: "reading" },
  { id: "dele_reading_gapped", label: "Part 2", nameKey: "dele_reading_gapped", group: "reading" },
  { id: "dele_reading_cloze", label: "Part 3", nameKey: "dele_reading_cloze", group: "reading" },
  // DELF Reading task types (each a standalone practice item under the Reading paper).
  { id: "delf_reading_mcq", label: "Part 1", nameKey: "delf_reading_mcq", group: "reading" },
  { id: "delf_reading_matching", label: "Part 2", nameKey: "delf_reading_matching", group: "reading" },
  // DELF Listening task types (each a standalone practice item under the Listening paper).
  { id: "delf_listening_mcq", label: "Part 1", nameKey: "delf_listening_mcq", group: "listening" },
  { id: "delf_listening_matching", label: "Part 2", nameKey: "delf_listening_matching", group: "listening" },
  // DELF Speaking tasks (each a standalone live practice under the Speaking paper).
  { id: "delf_speaking_monologue", label: "Part 1", nameKey: "delf_speaking_monologue", group: "speaking" },
  { id: "delf_speaking_interaction", label: "Part 2", nameKey: "delf_speaking_interaction", group: "speaking" },
  // TOEFL iBT task types (each a standalone practice item under its section).
  // Label is "Part N" so the 36px badge shows a clean number (it strips "Part ").
  { id: "toefl_reading_mcq", label: "Part 1", nameKey: "toefl_reading_mcq", group: "reading" },
  { id: "toefl_listening_mcq", label: "Part 1", nameKey: "toefl_listening_mcq", group: "listening" },
  { id: "toefl_speaking_independent", label: "Part 1", nameKey: "toefl_speaking_independent", group: "speaking" },
  { id: "toefl_speaking_integrated", label: "Part 2", nameKey: "toefl_speaking_integrated", group: "speaking" },
  { id: "writing_part1", label: "Part 1", nameKey: "writing_part1", group: "writing" },
  { id: "writing_part2", label: "Part 2", nameKey: "writing_part2", group: "writing" },
  // IELTS Listening task types (each a standalone practice item under the Listening paper).
  { id: "ielts_listening_completion", label: "Part 1", nameKey: "ielts_listening_completion", group: "listening" },
  { id: "ielts_listening_mcq", label: "Part 2", nameKey: "ielts_listening_mcq", group: "listening" },
  { id: "listening_part1", label: "Part 1", nameKey: "listening_part1", group: "listening" },
  { id: "listening_part2", label: "Part 2", nameKey: "listening_part2", group: "listening" },
  { id: "listening_part3", label: "Part 3", nameKey: "listening_part3", group: "listening" },
  { id: "listening_part4", label: "Part 4", nameKey: "listening_part4", group: "listening" },
  // DELE Listening task types (each a standalone practice item under the Listening paper).
  { id: "dele_listening_mcq", label: "Part 1", nameKey: "dele_listening_mcq", group: "listening" },
  { id: "dele_listening_matching", label: "Part 2", nameKey: "dele_listening_matching", group: "listening" },
  { id: "speaking_part1", label: "Part 1", nameKey: "speaking_part1", group: "speaking" },
  { id: "speaking_part2", label: "Part 2", nameKey: "speaking_part2", group: "speaking" },
  { id: "speaking_part3", label: "Part 3", nameKey: "speaking_part3", group: "speaking" },
  { id: "speaking_part4", label: "Part 4", nameKey: "speaking_part4", group: "speaking" },
  // IELTS Speaking parts (each a standalone live practice under the Speaking paper).
  { id: "ielts_speaking_part1", label: "Part 1", nameKey: "ielts_speaking_part1", group: "speaking" },
  { id: "ielts_speaking_part2", label: "Part 2", nameKey: "ielts_speaking_part2", group: "speaking" },
  { id: "ielts_speaking_part3", label: "Part 3", nameKey: "ielts_speaking_part3", group: "speaking" },
  // DELE Speaking tasks (each a standalone live practice under the Speaking paper).
  { id: "dele_speaking_monologo", label: "Part 1", nameKey: "dele_speaking_monologo", group: "speaking" },
  { id: "dele_speaking_photo", label: "Part 2", nameKey: "dele_speaking_photo", group: "speaking" },
];

// Cambridge-style papers: Reading and Use of English share one paper, then
// Writing, Listening, and Speaking. Each paper renders only its supported parts,
// so a Writing-only exam (IELTS) shows just the Writing paper.
const PAPERS: { labelKey: string; groups: GroupKey[] }[] = [
  { labelKey: "selector.paperReadingUoe", groups: ["useOfEnglish", "reading"] },
  { labelKey: "groups.writing", groups: ["writing"] },
  { labelKey: "groups.listening", groups: ["listening"] },
  { labelKey: "groups.speaking", groups: ["speaking"] },
];

// Exam families. English exams split by scale (Cambridge = CEFR, IELTS = 9-band);
// non-English exams (DELE = Spanish) get their own family so a Spanish exam never
// lands inside the "Cambridge English" tab. Empty families are dropped, so DELE
// only appears once an es exam exists in the registry.
const EXAM_FAMILIES: { labelKey: string; exams: Exam[] }[] = [
  {
    labelKey: "selector.familyCambridge",
    exams: EXAM_ORDER.filter((e) => examLanguage(e) === "en" && examScale(e) === "cefr"),
  },
  {
    labelKey: "selector.familyIelts",
    exams: EXAM_ORDER.filter((e) => examLanguage(e) === "en" && examScale(e) === "ielts_9band"),
  },
  {
    labelKey: "selector.familyDele",
    exams: EXAM_ORDER.filter((e) => examLanguage(e) === "es"),
  },
  {
    labelKey: "selector.familyDelf",
    exams: EXAM_ORDER.filter((e) => examLanguage(e) === "fr"),
  },
  {
    labelKey: "selector.familyToefl",
    exams: EXAM_ORDER.filter((e) => examScale(e) === "toefl_30"),
  },
].filter((family) => family.exams.length > 0);

function ChevronRight() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

export function PracticeSelectorForm() {
  const router = useRouter();
  const t = useTranslations("practice");
  const [step, setStep] = useState<"exam" | "parts">("exam");
  const [exam, setExam] = useState<Exam>("FCE");
  const [part, setPart] = useState<string>("part1");
  const [genre, setGenre] = useState<WritingGenre | null>(null);

  const partOptions = useMemo(
    () =>
      PART_OPTIONS.filter((option) => examSupportsPart(exam, option.id as PartId)).map((option) => {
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
    <Section maxWidth="2xl" spacing="default">
      <p className="eyebrow mb-3">{t("selector.eyebrow")}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-3">
        {t("selector.heading")}
      </h1>
      <p className="lede mb-12">{t("selector.lede")}</p>

      {step === "exam" ? (
        <div className="space-y-12">
          {EXAM_FAMILIES.map((family) => (
            <div key={family.labelKey}>
              <p className="eyebrow mb-4">{t(family.labelKey)}</p>
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {family.exams.map((id, index) => {
                  const meta = EXAM_REGISTRY[id].display;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => chooseExam(id)}
                      className="text-left transition-all duration-300 ease-organic hover:-translate-y-1"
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
                            <p className="mt-1 text-sm font-semibold text-[#C18C5D]">
                              {meta.subtitle}
                            </p>
                            <p className="mt-3 text-sm text-[#78786C]">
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
              <span className="text-sm font-semibold text-[#C18C5D]">{examMeta.subtitle}</span>
            </div>
            <button
              type="button"
              onClick={() => setStep("exam")}
              className="flex items-center gap-2 rounded-full border border-[#DED8CF] px-4 py-2 text-sm font-bold text-[#4A4A40] transition-colors hover:border-[#5D7052]/60 hover:text-[#5D7052]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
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
                            {option.label.replace("Part ", "")}
                          </span>
                          <span className="flex-1">
                            <span className="block text-xs uppercase tracking-widest font-bold text-[#C18C5D]">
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
                    <span className="ml-auto text-sm text-[#78786C]">{wordTarget}</span>
                  ) : null}
                </Card>
              ) : (
                <>
                  <p className="text-sm text-[#78786C] mb-4">{t("selector.genrePick")}</p>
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
                    <p className="mt-4 text-xs text-[#78786C]">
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
              <p className="text-sm text-[#78786C]">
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
              </Button>
            </Card>
          </div>
        </div>
      )}
    </Section>
  );
}
