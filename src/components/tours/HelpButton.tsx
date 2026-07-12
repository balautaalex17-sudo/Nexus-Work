"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import CircleQuestionMarkIcon from "@hugeicons/core-free-icons/CircleQuestionMarkIcon";
import { useTranslations } from "next-intl";
import { useTours } from "./TourProvider";

export function HelpButton() {
  const t = useTranslations("tours");
  const { replay } = useTours();
  return (
    <button
      type="button"
      onClick={replay}
      aria-label={t("helpLabel")}
      title={t("helpLabel")}
      className="flex h-9 w-9 items-center justify-center rounded-full text-[#676256] transition-colors hover:bg-[#5D7052]/10 hover:text-[#2C2C24]"
    >
      <HugeiconsIcon icon={CircleQuestionMarkIcon} size={20} strokeWidth={2} aria-hidden />
    </button>
  );
}
