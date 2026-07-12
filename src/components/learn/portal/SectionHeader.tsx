import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";

// A portal section heading ("Top recommendations", "Latest news", …) with an
// optional trailing link/action on the right — the mockups' recurring pattern.

export function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: { label: string; href?: string; onClick?: () => void };
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="font-display text-xl font-bold text-[#2C2C24] sm:text-2xl">{title}</h2>
      {action &&
        (action.href ? (
          <Link
            href={action.href}
            className="inline-flex flex-none items-center gap-1 text-sm font-bold text-[#5D7052] transition-colors hover:text-[#4A5A41]"
          >
            {action.label} <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} aria-hidden />
          </Link>
        ) : (
          <button
            type="button"
            onClick={action.onClick}
            className="inline-flex flex-none items-center gap-1 text-sm font-bold text-[#5D7052] transition-colors hover:text-[#4A5A41]"
          >
            {action.label} <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} aria-hidden />
          </button>
        ))}
    </div>
  );
}
