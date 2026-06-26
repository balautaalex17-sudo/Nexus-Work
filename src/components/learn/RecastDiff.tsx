"use client";

import { ArrowDown, BookOpen } from "@phosphor-icons/react/dist/ssr";
import { recast } from "@/lib/teaching/stub";

// The recast debrief [3] — the learner's output returned as a corrective recast
// (what you said → the natural way, delta highlighted), plus a short note that
// deep-links into the Theory Notebook. One small fix, framed kindly.

export function RecastDiff({ onDone }: { onDone: () => void }) {
  return (
    <div>
      <p className="eyebrow">Feedback</p>
      <h2 className="font-display text-2xl font-bold text-[#2C2C24]">One small fix</h2>

      <div className="mt-4 space-y-3">
        <div className="rounded-2xl border border-[#DED8CF]/70 bg-[#FEFEFA] p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#A6A192]">You said</p>
          <p className="m-0 mt-1 text-[1.05rem] leading-snug text-[#45403A]">
            {recast.said.map((s, i) =>
              s.type === "wrong" ? (
                <span key={i} className="text-[#A85448] line-through decoration-2">
                  {s.text}
                </span>
              ) : (
                <span key={i}>{s.text}</span>
              ),
            )}
          </p>
        </div>

        <div className="flex justify-center">
          <ArrowDown size={20} weight="bold" className="text-[#C18C5D]" aria-hidden />
        </div>

        <div className="rounded-2xl border border-[#5D7052]/30 bg-[#5D7052]/8 p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5D7052]">The natural way</p>
          <p className="m-0 mt-1 text-[1.05rem] font-semibold leading-snug text-[#2C2C24]">{recast.natural}</p>
        </div>

        <p className="m-0 text-sm leading-snug text-[#45403A]">
          {recast.note}{" "}
          <button type="button" className="inline-flex items-center gap-1 align-baseline font-bold text-[#5D7052]">
            <BookOpen size={13} weight="bold" /> Read more
          </button>
        </p>
      </div>

      <button type="button" className="submit-btn mt-6" onClick={onDone}>
        See your progress
      </button>
    </div>
  );
}
