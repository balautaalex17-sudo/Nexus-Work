"use client";

import type { MouseEvent } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Bookmark01Icon from "@hugeicons/core-free-icons/Bookmark01Icon";
import { cn } from "@/lib/utils";

// The bookmark toggle that sits INSIDE link cards/rows — it must eat the click
// so tapping it never navigates. Two palettes: `dark` for the hero overlay,
// light for cream rows.

export function BookmarkButton({
  saved,
  onToggle,
  dark = false,
  className,
}: {
  saved: boolean;
  onToggle: () => void;
  dark?: boolean;
  className?: string;
}) {
  const t = useTranslations("learn");
  const handle = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggle();
  };
  return (
    <button
      type="button"
      onClick={handle}
      aria-label={saved ? t("portal.removeSaved") : t("portal.save")}
      aria-pressed={saved}
      title={saved ? t("portal.removeSaved") : t("portal.save")}
      className={cn(
        "flex h-9 w-9 flex-none items-center justify-center rounded-full transition-[transform,colors] duration-100 active:scale-90",
        dark
          ? "bg-black/35 text-white backdrop-blur-sm hover:bg-black/55"
          : "text-[#6E6A5B] hover:bg-[#5D7052]/10 hover:text-[#5D7052]",
        saved && (dark ? "text-[#F5D9A8]" : "text-[#5D7052]"),
        className,
      )}
    >
      <HugeiconsIcon icon={Bookmark01Icon} size={18} strokeWidth={saved ? 2.25 : 2} aria-hidden />
    </button>
  );
}
