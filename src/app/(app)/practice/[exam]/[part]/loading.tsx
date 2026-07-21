"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  PracticePreparation,
  type PreparationKind,
} from "@/components/practice/PracticePreparation";
import { isListeningSlug, isSpeakingSlug } from "@/lib/exams/slugs";
import { formatPartLabel, PART_NAMES } from "@/lib/exercises/itemDetails";
import { PART_INSTRUCTIONS, PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { EXAM_CODES, partSchema, type Exam, type PartId } from "@/lib/exercises/types";
import { isWritingPart, type WritingPartId, writingExamSpec } from "@/lib/exercises/writing";

const EXAM_LABELS: Record<string, string> = {
  KET: "A2 Key",
  PET: "B1 Preliminary",
  FCE: "B2 First",
  CAE: "C1 Advanced",
  CPE: "C2 Proficiency",
};

export default function PracticeLoading() {
  const params = useParams<{ exam?: string; part?: string }>();
  const t = useTranslations("errors");
  const examLabel = params.exam ? EXAM_LABELS[params.exam] ?? params.exam : "Cambridge English";
  const exam = params.exam;
  const part = params.part;
  const validExam = EXAM_CODES.includes(exam as Exam) ? (exam as Exam) : null;
  const validPart = partSchema.safeParse(part).success ? (part as PartId) : null;
  const partName = part ? PART_NAMES[part] ?? formatPartLabel(part) : "Practice paper";
  const kind: PreparationKind = !part
    ? "generic"
    : isWritingPart(part)
      ? "writing"
      : isListeningSlug(part)
        ? "listening"
        : isSpeakingSlug(part)
          ? "speaking"
          : "reading";

  let title: string;
  if (validExam && part && isWritingPart(part)) {
    const spec = writingExamSpec(validExam, part as WritingPartId);
    title = t("loading.practice.writingTask", { label: spec.selectorLabel });
  } else {
    title = part
      ? t("loading.practice.preparing", { name: partName })
      : t("loading.practice.preparingPaper");
  }

  return (
    <div className="px-4 pb-10 pt-5 sm:px-6 md:pt-8 lg:px-8">
      <PracticePreparation
        examLabel={examLabel}
        paperLabel={validPart ? PART_INSTRUCTIONS[validPart].heading.split("·")[0].trim() : partName}
        title={title}
        kind={kind}
        questionCount={
          validPart
            ? PART_QUESTION_RANGE[validPart].end - PART_QUESTION_RANGE[validPart].start + 1
            : undefined
        }
      />
    </div>
  );
}
