"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// A small "Start free" pill that slides up from the bottom once the hero has
// scrolled out of view (a scroll threshold ~80% of the first viewport), then
// stays until dismissed. transform/opacity only. Under reduced-motion it fades
// in without the slide (CSS). A conversion nudge for visitors who scroll deep.

export function StickyCta() {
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
        "sticky-cta fixed inset-x-0 bottom-4 z-40 flex justify-center px-4",
        show && "show",
      )}
    >
      <div className="flex items-center gap-3 rounded-full border border-[#E6DCCD] bg-[#FFFDF8]/95 py-2 pl-5 pr-2 shadow-[0_18px_40px_-18px_rgba(44,44,36,0.4)] backdrop-blur">
        <span className="text-[13px] font-semibold text-[#2C2C24]">Ready to try a real paper?</span>
        <Link
          href="/signup"
          className="rounded-full bg-[#5D7052] px-4 py-2 text-[13px] font-bold text-white transition-colors hover:bg-[#486040]"
        >
          Start free
        </Link>
        <button
          type="button"
          onClick={() => {
            dismissed.current = true;
            setShow(false);
          }}
          aria-label="Dismiss"
          className="flex h-7 w-7 flex-none items-center justify-center rounded-full text-[#A6A192] transition-colors hover:bg-[#5D7052]/10 hover:text-[#5C5C50]"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
