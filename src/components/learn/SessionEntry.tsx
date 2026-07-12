"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon";

// The frictionless one-tap entry (Trigger → Action). A single big, breathing CTA
// that drops the learner straight into the loop — never a menu, never a blank
// page. Resumes the last lesson when one is open.

export function SessionEntry({
  topic,
  minutes,
  resume = false,
}: {
  topic: string;
  minutes: number;
  resume?: boolean;
}) {
  const t = useTranslations("learn");
  const router = useRouter();
  const [going, setGoing] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        setGoing(true);
        router.push("/learn/session");
      }}
      aria-busy={going}
      className="group relative inline-block w-full text-left sm:w-auto"
    >
      <span className="entry-breathe absolute inset-0 rounded-full bg-[#5D7052]/25 blur-xl" aria-hidden />
      <span className="relative flex items-center gap-4 rounded-full bg-[#5D7052] px-6 py-4 text-white shadow-lift transition-transform duration-200 group-hover:scale-[1.02] group-active:scale-[0.98]">
        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-white/15">
          <HugeiconsIcon icon={PlayIcon} size={22} strokeWidth={2.25} aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block font-display text-lg font-bold leading-tight">
            {resume ? t("sessionEntry.resume") : t("sessionEntry.start")}
          </span>
          <span className="block truncate text-sm text-white/80">
            {t("sessionEntry.meta", { minutes, topic })}
          </span>
        </span>
        <HugeiconsIcon icon={ArrowRight01Icon} size={20} strokeWidth={2} aria-hidden className="ml-2 flex-none transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}
