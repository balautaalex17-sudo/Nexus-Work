"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

// FAQ accordion — converts skeptics with truthful answers. Each row expands via
// the grid-template-rows 0fr -> 1fr technique (no height jank) with a rotating
// chevron. Rows toggle independently. Answers are accurate: it is free to try,
// marking is to the real mark scheme, an account saves your history.

const FAQS: { q: string; a: string }[] = [
  {
    q: "Which exams does it cover?",
    a: "Cambridge (KET, PET, FCE, CAE, CPE), IELTS Academic & General, TOEFL iBT, Spanish DELE, and French DELF/DALF — across all four skills, A1 to C2.",
  },
  {
    q: "Is it free?",
    a: "Yes — you can start practising for free, no card needed. Create an account to save your history, track readiness, and drill your past mistakes.",
  },
  {
    q: "How accurate is the marking?",
    a: "Objective questions are marked exactly. Writing and speaking are graded against the real exam's official mark scheme and band descriptors, with feedback that explains each score.",
  },
  {
    q: "Do I need an account?",
    a: "You need a free account to save attempts, see your progress, and have your mistakes remembered for targeted practice. Everything stays tied to your account only.",
  },
  {
    q: "Which levels can I practise?",
    a: "Every level from A1 to C2. Papers are generated to match your exam and target level, so the difficulty is right whether you're starting out or sitting an advanced exam.",
  },
];

export function FaqAccordion() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl divide-y divide-[#ECE6DC] overflow-hidden rounded-[1.5rem] border border-[#ECE6DC] bg-[#FFFDF8]">
      {FAQS.map((faq, i) => {
        const isOpen = open === i;
        return (
          <div key={i}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-7"
            >
              <span className="font-display text-[16px] font-semibold text-[#2C2C24]">{faq.q}</span>
              <svg
                className={cn("faq-chevron h-5 w-5 flex-none text-[#5D7052]", isOpen && "open")}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <div className={cn("faq-answer px-5 sm:px-7", isOpen && "open")}>
              <div>
                <p className="pb-5 text-[14px] leading-relaxed text-[#78786C]">{faq.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
