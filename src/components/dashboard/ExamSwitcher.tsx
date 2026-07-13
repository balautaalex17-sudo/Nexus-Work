"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import ChevronDownIcon from "@hugeicons/core-free-icons/ChevronDownIcon";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { updateProfileAction } from "@/actions/profile";
import { type Exam } from "@/lib/exercises/types";
import { EXAM_REGISTRY } from "@/lib/exams/registry";
import { EXAM_FAMILIES } from "@/lib/exams/partCatalog";

// Grouped <optgroup> families come from the shared exam-family catalog
// (Cambridge / IELTS / DELE / DELF / Goethe / TOEFL), so the dashboard picker
// stays in lockstep with the practice selector, mock picker, and custom-test
// builder — a new exam family shows up here the moment it lands in the catalog.

/**
 * Lets the learner set their target exam straight from the Dashboard, scoping the
 * WHOLE dashboard (stats, readiness, mistakes, completed papers) to that exam.
 * Selecting one navigates to `/dashboard?exam=<code>` so the server re-renders the
 * scoped view instantly, and fires the profile save in the background (so the
 * choice persists as the default and Settings stays in sync). No new column.
 */
export function ExamSwitcher({ current }: { current: Exam }) {
  const router = useRouter();
  const t = useTranslations("dashboard.home.examSwitcher");
  const tp = useTranslations("practice");
  const [value, setValue] = useState<Exam>(current);
  const [pending, startTransition] = useTransition();

  // Keep the control in sync if the viewed exam changes from elsewhere (e.g.
  // navigating to the bare /dashboard, which reads the persisted profile target).
  useEffect(() => {
    setValue(current);
  }, [current]);

  const onSelect = (next: Exam) => {
    if (next === value) return;
    setValue(next);
    // Instant view switch via the URL — the server re-renders the scoped
    // dashboard without waiting on the DB write.
    startTransition(() => {
      router.push(`/dashboard?exam=${next}`, { scroll: false });
    });
    // Persist as the default in the background (Settings + next no-param load).
    void updateProfileAction({ targetExam: next });
  };

  const subtitle = EXAM_REGISTRY[value].display.subtitle;

  return (
    // w-fit keeps the tour anchor hugging the visible control — a full-width
    // row would center the tour tooltip over empty space.
    <div className="flex w-fit flex-wrap items-center gap-3" data-tour="dash-exam">
      <label htmlFor="dashboard-exam" className="eyebrow !mb-0 text-[#676256]">
        {t("label")}
      </label>
      <div className="relative">
        <select
          id="dashboard-exam"
          value={value}
          disabled={pending}
          onChange={(e) => onSelect(e.target.value as Exam)}
          className="h-11 appearance-none rounded-full border border-[#DED8CF] bg-white/70 pl-5 pr-11 text-sm font-bold text-[#2C2C24] outline-none transition-all duration-200 focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30 disabled:opacity-60"
        >
          {EXAM_FAMILIES.map((family) => (
            <optgroup key={family.labelKey} label={tp(family.labelKey)}>
              {family.exams.map((code) => (
                <option key={code} value={code}>
                  {EXAM_REGISTRY[code].display.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <HugeiconsIcon icon={ChevronDownIcon}
          aria-hidden strokeWidth={2}
          size={14}
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#676256]"
        />
      </div>
      <span className="text-sm font-semibold text-[#8F5E35]">
        {pending ? t("saving") : subtitle}
      </span>
    </div>
  );
}
