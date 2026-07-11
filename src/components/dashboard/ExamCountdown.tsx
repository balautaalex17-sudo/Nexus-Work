import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import type { PacingVerdict } from "@/lib/study/homeSignals";

// The honest exam countdown beneath the readiness ring. Days-only by default; a
// directional pacing pill only when the data supports it (the verdict is gated
// upstream in homeSignals.pacingVerdict). No exam date → a "Set your exam date"
// link, never a broken skeleton. Never a red/alarming verdict.

interface ExamCountdownProps {
  hasExamDate: boolean;
  daysUntilExam: number | null;
  examName: string | null;
  pacing: PacingVerdict;
}

export async function ExamCountdown({ hasExamDate, daysUntilExam, examName, pacing }: ExamCountdownProps) {
  const t = await getTranslations("dashboard.home");

  if (!hasExamDate) {
    return (
      <Link
        href="/dashboard/plan"
        className="mt-3 inline-block border-b-0 text-xs font-semibold text-[#5D7052] hover:underline"
      >
        {t("countdown.setDate")} →
      </Link>
    );
  }

  if (daysUntilExam === null || daysUntilExam <= 0) return null;

  const pacingText =
    pacing === "gaining" ? t("pacing.gaining") : pacing === "holding" ? t("pacing.holding") : null;

  return (
    <div className="mt-3 text-center">
      <p className="text-[13px] font-semibold text-[#5C5C50]">
        {t("countdown.days", { count: daysUntilExam, exam: examName ?? "" })}
      </p>
      {pacingText ? (
        <span
          className={cn(
            "mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold",
            pacing === "gaining" ? "bg-[#5D7052]/[0.12] text-[#5D7052]" : "bg-[#8F5E35]/15 text-[#9A6A3D]",
          )}
        >
          {pacingText}
        </span>
      ) : null}
    </div>
  );
}
