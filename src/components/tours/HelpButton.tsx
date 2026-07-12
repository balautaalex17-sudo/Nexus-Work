"use client";

import { Question } from "@phosphor-icons/react/dist/ssr";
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
      <Question size={20} weight="bold" aria-hidden />
    </button>
  );
}
