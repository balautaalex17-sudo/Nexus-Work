import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon";
import BookOpen01Icon from "@hugeicons/core-free-icons/BookOpen01Icon";
import ChartIncreaseIcon from "@hugeicons/core-free-icons/ChartIncreaseIcon";
import { Card } from "@/components/ui/Card";
import type { RecapItem } from "@/lib/teaching/stub";

// The "since you were gone" recap (L6 / FOMO) — what changed while the learner was
// away. Manufactures a daily reason to open, honestly (real reviews due, real
// progress, a real next-content teaser).

function icon(kind: RecapItem["kind"]) {
  if (kind === "reviews") return <HugeiconsIcon icon={Refresh01Icon} size={18} strokeWidth={2} className="text-[#8F5E35]" />;
  if (kind === "improved") return <HugeiconsIcon icon={ChartIncreaseIcon} size={18} strokeWidth={2} className="text-[#5D7052]" />;
  return <HugeiconsIcon icon={BookOpen01Icon} size={18} strokeWidth={2} className="text-[#183F73]" />;
}

export async function SinceYouWereGone({ items }: { items: RecapItem[] }) {
  if (items.length === 0) return null;
  const t = await getTranslations("learn");
  return (
    <Card shapeIndex={3} className="space-y-3">
      <p className="eyebrow">{t("sinceGone.eyebrow")}</p>
      <ul className="space-y-2.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#F0EBE5]">
              {icon(it.kind)}
            </span>
            <span className="text-sm leading-snug text-[#45403A]">{it.text}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
