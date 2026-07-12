"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// A small "Start free" pill that slides up from the bottom once the hero has
// scrolled out of view (a scroll threshold ~80% of the first viewport), then
// stays until dismissed. transform/opacity only. Under reduced-motion it fades
// in without the slide (CSS). A conversion nudge for visitors who scroll deep.

export function StickyCta() {
  const t = useTranslations("landing");
  const [show, setShow] = useState(false);
  const dismissed = useRef(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      if (dismissed.current) return;
      setShow(window.scrollY > window.innerHeight * 0.85);
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      className={cn(
        "sticky-cta fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4",
        show && "show",
      )}
    >
      <div className="flex items-center gap-3 rounded-full border border-[#E6DCCD] bg-[#FFFDF8]/95 py-2 pl-5 pr-2 shadow-[0_18px_40px_-18px_rgba(44,44,36,0.4)] backdrop-blur">
        <span className="text-[13px] max-lg:text-[12px] min-w-0 truncate font-semibold text-[#2C2C24]">
          {t("cta.stickyPrompt")}
        </span>
        <Link
          href="/signup"
          className="flex-none whitespace-nowrap rounded-full bg-[#5D7052] px-4 py-2 max-lg:px-5 max-lg:py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#486040]"
        >
          {t("cta.startFree")}
        </Link>
        <button
          type="button"
          onClick={() => {
            dismissed.current = true;
            setShow(false);
          }}
          aria-label={t("cta.dismiss")}
          className="flex h-7 w-7 max-lg:h-10 max-lg:w-10 flex-none items-center justify-center rounded-full text-[#6E6A5B] transition-colors hover:bg-[#5D7052]/10 hover:text-[#5C5C50]"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} aria-hidden />
        </button>
      </div>
    </div>
  );
}
