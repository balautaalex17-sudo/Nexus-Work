"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// "Built for real exams" — the breadth band. Shows the actual exams the
// platform supports (Cambridge KET–CPE, IELTS, TOEFL, Spanish DELE, French
// DELF/DALF, German Goethe). No unbuilt exams, no fabricated counts. The nodes cascade in
// (45ms stagger) when the band scrolls into view; reduced-motion shows them
// immediately. Self-contained IO so the page doesn't wrap it in a second reveal.

const EXAMS: { code: string; sub: string; color: string }[] = [
  { code: "KET", sub: "A2 Key", color: "#5D7052" },
  { code: "PET", sub: "B1 Preliminary", color: "#5D7052" },
  { code: "FCE", sub: "B2 First", color: "#2C2C24" },
  { code: "CAE", sub: "C1 Advanced", color: "#183F73" },
  { code: "CPE", sub: "C2 Proficiency", color: "#183F73" },
  { code: "IELTS", sub: "Academic & General", color: "#8F5E35" },
  { code: "TOEFL", sub: "iBT", color: "#2C2C24" },
  { code: "DELE", sub: "Español A1–C2", color: "#8F5E35" },
  { code: "DELF", sub: "Français A1–C2", color: "#183F73" },
  { code: "Goethe", sub: "Deutsch A1–C2", color: "#5D7052" },
];

export function ExamConstellation() {
  const t = useTranslations("landing");
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  return (
    <div ref={ref} className="relative">
      {/* The connecting line, only where the nodes sit in a single row. */}
      <div
        aria-hidden
        className="absolute left-0 right-0 top-1/2 hidden -translate-y-1/2 border-t border-dashed border-[#DED8CF] xl:block"
      />
      <ul
        aria-label={t("exams.eyebrow")}
        tabIndex={0}
        className="relative flex flex-wrap items-start justify-center gap-x-6 gap-y-6 outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052]/50 focus-visible:ring-offset-4 sm:gap-x-8 md:gap-x-10 md:gap-y-8 xl:flex-nowrap xl:justify-between max-md:!flex-nowrap max-md:justify-start max-md:overflow-x-auto max-md:no-scrollbar max-md:snap-x max-md:snap-mandatory max-md:gap-x-7 max-md:px-8 max-md:-mx-4 max-md:pb-2 max-md:scroll-px-8"
      >
        {EXAMS.map((exam, i) => (
          <li
            key={exam.code}
            className={cn(
              "exam-node flex flex-col items-center text-center max-md:snap-center max-md:flex-none",
              shown && "in",
            )}
            style={{ transitionDelay: `${i * 45}ms` }}
          >
            <span className="mb-1.5 block h-2 w-2 rounded-full" style={{ background: exam.color }} aria-hidden />
            <span className="font-display text-xl font-bold leading-none" style={{ color: exam.color }}>
              {exam.code}
            </span>
            <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-[#6E6A5B]">
              {exam.sub}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
