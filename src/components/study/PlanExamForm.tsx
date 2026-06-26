"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { updateProfileAction } from "@/actions/profile";
import { type Exam } from "@/lib/exercises/types";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/profile/types";
import { EXAM_ORDER, EXAM_REGISTRY } from "@/lib/exams/registry";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

// The target exam, current level, and exam date drive the study plan, so they're
// collected here on the Plan page (not in Settings). If the learner doesn't know
// their level, they can take the placement test. Saving refreshes the page so the
// backward schedule rebuilds. Reuses the `settings` + `dashboard.diagnostics`
// namespaces so no new i18n keys are needed.
const labelClass = "mb-2 ml-5 block text-xs font-bold uppercase tracking-wider text-[#78786C]";
const selectClass =
  "h-12 w-full rounded-full border border-[#DED8CF] bg-white/60 px-5 text-sm text-[#2C2C24] outline-none transition-all duration-200 focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDFCF8]";

export function PlanExamForm({
  initialExam,
  initialLevel,
  initialDate,
}: {
  initialExam: string;
  initialLevel: string;
  initialDate: string;
}) {
  const t = useTranslations("settings");
  const td = useTranslations("dashboard.diagnostics");
  const router = useRouter();
  const [targetExam, setTargetExam] = useState(initialExam);
  const [cefrLevel, setCefrLevel] = useState(initialLevel);
  const [examDate, setExamDate] = useState(initialDate);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    setError(null);
    startTransition(async () => {
      const result = await updateProfileAction({
        targetExam: (targetExam || null) as Exam | null,
        cefrLevel: (cefrLevel || null) as CefrLevel | null,
        examDate: examDate || null,
      });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="mx-auto max-w-2xl text-left">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="planTargetExam" className={labelClass}>
            {t("study.targetExam")}
          </label>
          <select
            id="planTargetExam"
            className={selectClass}
            value={targetExam}
            onChange={(e) => setTargetExam(e.target.value)}
          >
            <option value="">{t("notSet")}</option>
            {EXAM_ORDER.map((code) => (
              <option key={code} value={code}>
                {EXAM_REGISTRY[code].display.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="planCefrLevel" className={labelClass}>
            {t("profile.cefrLevel")}
          </label>
          <select
            id="planCefrLevel"
            className={selectClass}
            value={cefrLevel}
            onChange={(e) => setCefrLevel(e.target.value)}
          >
            <option value="">{t("notSet")}</option>
            {CEFR_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
          <Link
            href="/placement"
            className="mt-2 ml-5 inline-block border-b-0 text-xs font-semibold text-[#5D7052] hover:underline"
          >
            {td("takePlacement")} →
          </Link>
        </div>
        <div>
          <label htmlFor="planExamDate" className={labelClass}>
            {t("study.examDate")}
          </label>
          <Input
            id="planExamDate"
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />
        </div>
      </div>
      <div className="mt-5 flex items-center justify-center gap-4 sm:justify-start">
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? t("saving") : t("save")}
        </Button>
        {error ? <span className="text-sm font-bold text-[#A85448]">{error}</span> : null}
      </div>
    </div>
  );
}
