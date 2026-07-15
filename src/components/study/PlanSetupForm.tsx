"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { updateProfileAction } from "@/actions/profile";
import { commitStudyPlan } from "@/actions/studyPlan";
import { type Exam } from "@/lib/exercises/types";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/profile/types";
import { EXAM_ORDER, EXAM_REGISTRY } from "@/lib/exams/registry";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

// Setup + commit flow for the committed study plan. Captures the commitment —
// target exam, exam date, and availability (days/week + minutes/day) — then calls
// commitStudyPlan, which generates the weighted weekly schedule and persists it
// (and syncs target_exam/exam_date to the profile). CEFR level is saved separately
// (it isn't part of the commitment). Reuses the `settings` + `dashboard.diagnostics`
// namespaces for shared labels; `dashboard.plan` for the availability + commit copy.

const labelClass = "mb-2 ml-5 block text-xs font-bold uppercase tracking-wider text-[#676256]";
const selectClass =
  "h-12 w-full rounded-full border border-[#DED8CF] bg-white/60 px-5 text-sm text-[#2C2C24] outline-none transition-all duration-200 focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDFCF8]";

const DAYS_OPTIONS = [2, 3, 4, 5, 6, 7];
const MINUTES_OPTIONS = [15, 30, 45, 60];

export function PlanSetupForm({
  initialExam,
  initialLevel,
  initialDate,
  initialDaysPerWeek = 5,
  initialMinutesPerDay = 30,
  ctaLabel,
}: {
  initialExam: string;
  initialLevel: string;
  initialDate: string;
  initialDaysPerWeek?: number;
  initialMinutesPerDay?: number;
  /** Override the commit button label (e.g. "Refresh my plan" when re-committing). */
  ctaLabel?: string;
}) {
  const t = useTranslations("settings");
  const td = useTranslations("dashboard.diagnostics");
  const tp = useTranslations("dashboard.plan");
  const router = useRouter();
  const [targetExam, setTargetExam] = useState(initialExam);
  const [cefrLevel, setCefrLevel] = useState(initialLevel);
  const [examDate, setExamDate] = useState(initialDate);
  const [daysPerWeek, setDaysPerWeek] = useState(initialDaysPerWeek);
  const [minutesPerDay, setMinutesPerDay] = useState(initialMinutesPerDay);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  const commit = () => {
    setError(null);
    if (!targetExam) {
      setError(tp("errorNoExam"));
      return;
    }
    if (!examDate) {
      setError(tp("errorNoDate"));
      return;
    }
    if (examDate < today) {
      setError(tp("errorPastDate"));
      return;
    }
    startTransition(async () => {
      // Save the level separately if it changed (not part of the commitment).
      if (cefrLevel && cefrLevel !== initialLevel) {
        await updateProfileAction({ cefrLevel: cefrLevel as CefrLevel });
      }
      const result = await commitStudyPlan({
        exam: targetExam as Exam,
        examDate,
        daysPerWeek,
        minutesPerDay,
      });
      if (!result.ok) {
        setError(result.error ?? tp("errorGeneric"));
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
            href={targetExam ? `/placement?exam=${targetExam}` : "/placement"}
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
            min={today}
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="planDaysPerWeek" className={labelClass}>
            {tp("daysPerWeekLabel")}
          </label>
          <select
            id="planDaysPerWeek"
            className={selectClass}
            value={daysPerWeek}
            onChange={(e) => setDaysPerWeek(Number(e.target.value))}
          >
            {DAYS_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {tp("daysPerWeekValue", { count: n })}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="planMinutesPerDay" className={labelClass}>
            {tp("minutesPerDayLabel")}
          </label>
          <select
            id="planMinutesPerDay"
            className={selectClass}
            value={minutesPerDay}
            onChange={(e) => setMinutesPerDay(Number(e.target.value))}
          >
            {MINUTES_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {tp("minutesValue", { count: n })}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-6 flex items-center justify-center gap-4 sm:justify-start">
        <Button type="button" onClick={commit} disabled={pending}>
          {pending ? t("saving") : (ctaLabel ?? tp("commitCta"))}
        </Button>
        {error ? <span className="text-sm font-bold text-[#A85448]">{error}</span> : null}
      </div>
    </div>
  );
}
