import Link from "next/link";
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import type { LooseEndView } from "@/actions/study";

// "One loose end": one real, quality-gated recent mistake with a one-tap drill.
// Drilling it (via the review queue) marks it reviewed-today, so it drains and
// the card advances/hides — no suppression state needed (KTD2). The explanation
// hint is the stored mistake pattern label when present; never fabricated.

export async function LooseEndCard({
  looseEnd,
  revealDelay,
}: {
  looseEnd: LooseEndView;
  revealDelay: number;
}) {
  const t = await getTranslations("dashboard.home");
  return (
    <Card
      shapeIndex={5}
      className="reveal relative h-full"
      style={{ "--reveal-delay": `${revealDelay}s` } as CSSProperties}
    >
      <p className="eyebrow mb-2 text-[#C18C5D]">{t("looseEnd.eyebrow")}</p>
      <p className="font-display text-xl text-[#2C2C24]">{looseEnd.partName}</p>
      <p className="mt-3 line-clamp-2 text-sm text-[#5C5C50]">{looseEnd.prompt}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="text-[#A6A192]">
          {t("looseEnd.youSaid")}{" "}
          <span className="font-semibold text-[#B6553A] line-through">{looseEnd.userAnswer}</span>
        </span>
        <span className="text-[#A6A192]">
          {t("looseEnd.answer")}{" "}
          <span className="font-semibold text-[#5D7052]">{looseEnd.correctAnswer}</span>
        </span>
      </div>
      {looseEnd.patternLabel ? (
        <span className="mt-3 inline-block rounded-full border border-[#DED8CF] bg-white px-3 py-1 text-[11px] font-semibold text-[#78786C]">
          {looseEnd.patternLabel}
        </span>
      ) : null}
      <div className="mt-5">
        <Link href="/dashboard/review">
          <Button variant="outline" size="sm">
            {t("looseEnd.fixIt")}
          </Button>
        </Link>
      </div>
    </Card>
  );
}
