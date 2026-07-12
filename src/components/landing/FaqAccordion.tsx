"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import ChevronDownIcon from "@hugeicons/core-free-icons/ChevronDownIcon";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// FAQ accordion — converts skeptics with truthful answers. Each row expands via
// the grid-template-rows 0fr -> 1fr technique (no height jank) with a rotating
// chevron. Rows toggle independently. Answers are accurate: it is free to try,
// marking is to the real mark scheme, an account saves your history.

const FAQ_KEYS = ["exams", "free", "accuracy", "account", "levels"] as const;

export function FaqAccordion() {
  const t = useTranslations("landing");
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl divide-y divide-[#ECE6DC] overflow-hidden rounded-[1.5rem] border border-[#ECE6DC] bg-[#FFFDF8]">
      {FAQ_KEYS.map((key, i) => {
        const isOpen = open === i;
        return (
          <div key={key}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-7 md:py-6"
            >
              <span className="font-display text-[16px] font-semibold text-[#2C2C24]">{t(`faq.${key}.q`)}</span>
              <HugeiconsIcon icon={ChevronDownIcon} strokeWidth={2}
                className={cn("faq-chevron h-5 w-5 flex-none text-[#5D7052]", isOpen && "open")}
                aria-hidden
              />
            </button>
            <div className={cn("faq-answer px-5 sm:px-7", isOpen && "open")}>
              <div>
                <p className="pb-5 text-[14px] leading-relaxed text-[#676256]">{t(`faq.${key}.a`)}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
