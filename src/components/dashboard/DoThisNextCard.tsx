import Link from "next/link";
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { BlobField } from "@/components/ui/BlobField";
import { LeafSprig } from "@/components/dashboard/Botanical";
import type { StudyAction, StudyActionKind, StudyFocusInput } from "@/lib/study/nextUp";

// The primary "Do this next" card. Beyond the action itself it now surfaces the
// weakest-area accuracy as a bold chip, a due-review pill when review isn't the
// top action, an honest "~N min" estimate, and a blob shape that varies by
// action kind so the card looks different day to day (return-visit novelty).

const SHAPE_BY_KIND: Record<StudyActionKind, number> = {
  review: 3,
  "weak-area": 1,
  placement: 2,
  momentum: 2,
};

interface DoThisNextCardProps {
  action: StudyAction;
  exam: StudyFocusInput["targetExam"];
  weakest: StudyFocusInput["weakest"];
  dueReviewCount: number;
  minutes: number | null;
  revealDelay: number;
}

export async function DoThisNextCard({
  action,
  exam,
  weakest,
  dueReviewCount,
  minutes,
  revealDelay,
}: DoThisNextCardProps) {
  const t = await getTranslations("dashboard.home");
  const tt = await getTranslations("dashboard.today");
  const showPill = dueReviewCount > 0 && action.kind !== "review";
  const showChip = action.kind === "weak-area" && weakest;
  const showMinutes = action.kind === "weak-area" && minutes !== null;

  return (
    <Card
      shapeIndex={SHAPE_BY_KIND[action.kind] ?? 2}
      className="reveal relative h-full overflow-hidden"
      style={{ "--reveal-delay": `${revealDelay}s` } as CSSProperties}
      data-tour="dash-next"
    >
      <BlobField
        animate
        blobs={[{ shape: 4, color: "#5D7052", size: 220, top: "-80px", right: "-80px", opacity: 0.1 }]}
      />
      <LeafSprig className="absolute -bottom-5 -right-2 -z-10 hidden h-28 w-20 rotate-[14deg] text-[#5D7052]/20 sm:block" />
      <p className="eyebrow mb-2">{t("doThisNext")}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="font-display text-3xl text-[#2C2C24]">{action.title}</h2>
        {showChip ? (
          <span className="rounded-full bg-[#183F73]/10 px-2.5 py-0.5 text-sm font-bold text-[#183F73]">
            {weakest!.accuracyPct}%
          </span>
        ) : null}
      </div>
      <p className="mt-3 max-w-2xl text-[#676256]">{action.blurb}</p>
      {showMinutes ? (
        <p className="mt-1 text-xs font-semibold text-[#6E6A5B]">{t("aboutMinutes", { count: minutes! })}</p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link href={action.href}>
          <Button>{action.cta}</Button>
        </Link>
        <Link href="/dashboard/plan">
          <Button variant="outline">{tt("viewFullPlan")}</Button>
        </Link>
        {showPill ? (
          <Link
            href={`/dashboard/review?exam=${exam}`}
            className="inline-flex items-center border-b-0 rounded-full bg-[#8F5E35]/15 px-3 py-1.5 text-xs font-bold text-[#9A6A3D] transition-colors hover:bg-[#8F5E35]/25"
          >
            {t("dueReview", { count: dueReviewCount })}
          </Link>
        ) : null}
      </div>
    </Card>
  );
}
