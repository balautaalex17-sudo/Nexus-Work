"use client";

import { useTranslations } from "next-intl";
import { PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import type { PartId } from "@/lib/exercises/types";

// The English marks strings in PART_QUESTION_RANGE map to these catalog keys
// so the localized label is shown (questionNumbers.ts stays the English source,
// also consumed by the generation prompt which must remain English).
function marksKey(marks: string): "oneEach" | "twoEach" | "aiFeedback" {
  if (marks === "2 marks each") return "twoEach";
  if (marks === "AI feedback") return "aiFeedback";
  return "oneEach";
}

interface ExerciseHeaderProps {
  partId: PartId;
  title: string;
  // Reading/listening parts use the wider `reading-*` layout variant.
  reading?: boolean;
}

// Shared, localized exercise header: the part label + title + marks row plus the
// rubric/instruction box. Replaces the duplicated blocks across every exercise
// component so heading/instruction/marks are translated in one place.
export function ExerciseHeader({ partId, title, reading = false }: ExerciseHeaderProps) {
  const t = useTranslations("parts");
  const range = PART_QUESTION_RANGE[partId];

  return (
    <>
      <div className={`part-header${reading ? " reading-part-header" : ""}`}>
        <span className="part-header__label">{t(`${partId}.heading`)}</span>
        <span className="part-header__title">{title}</span>
        <span className="part-header__marks">{t(`marks.${marksKey(range.marks)}`)}</span>
      </div>
      <div className={`instructions-box${reading ? " reading-instructions-box" : ""}`}>
        <strong>{t("instructionsLabel")}</strong> {t(`${partId}.instruction`)}
      </div>
    </>
  );
}
