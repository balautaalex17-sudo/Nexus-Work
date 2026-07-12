"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import BookOpen01Icon from "@hugeicons/core-free-icons/BookOpen01Icon";
import { recast as stubRecast } from "@/lib/teaching/stub";
import type { Recast } from "@/lib/teaching/feedTypes";
import { matchTheoryEntry } from "@/lib/teaching/theory/match";

// The recast debrief [3] — the learner's output returned as a corrective recast
// (what you said → the natural way, delta highlighted), plus a short kind note.
// One small fix. Driven by a real recast when provided (the live conversation);
// falls back to the stub for the session shell.

export function RecastDiff({ recast = stubRecast, onDone }: { recast?: Recast; onDone: () => void }) {
  const t = useTranslations("learn.recast");
  // Deep-link into the matching grammar rule, but ONLY on a confident taxonomy hit
  // (omitted otherwise — never a broken link; old recasts have no topic).
  const theoryId = matchTheoryEntry(recast.topic);
  return (
    <div>
      <p className="eyebrow">{t("eyebrow")}</p>
      <h2 className="font-display text-2xl font-bold text-[#2C2C24]">{t("title")}</h2>

      <div className="mt-4 space-y-3">
        <div className="rounded-2xl border border-[#DED8CF]/70 bg-[#FEFEFA] p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">{t("youSaid")}</p>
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
          <HugeiconsIcon icon={ArrowDown01Icon} size={20} strokeWidth={2} className="text-[#8F5E35]" aria-hidden />
        </div>

        <div className="rounded-2xl border border-[#5D7052]/30 bg-[#5D7052]/8 p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5D7052]">{t("naturalWay")}</p>
          <p className="m-0 mt-1 text-[1.05rem] font-semibold leading-snug text-[#2C2C24]">{recast.natural}</p>
        </div>

        {recast.note ? <p className="m-0 text-sm leading-snug text-[#45403A]">{recast.note}</p> : null}

        {theoryId && (
          <Link
            href={`/learn/theory/${theoryId}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#5D7052]/40 bg-[#5D7052]/8 px-4 py-2 text-sm font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/12"
          >
            <HugeiconsIcon icon={BookOpen01Icon} size={15} strokeWidth={2} aria-hidden /> {t("learnTheRule")}
          </Link>
        )}
      </div>

      <button type="button" className="submit-btn mt-6" onClick={onDone}>
        {t("seeYourProgress")}
      </button>
    </div>
  );
}
