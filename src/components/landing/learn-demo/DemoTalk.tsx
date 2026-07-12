"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import type { DemoTalkExchange } from "./demoData";

// The demo's Talk tab: a canned 2-bubble exchange (preset stories carry their
// own, live articles use the story-agnostic GENERIC_TALK), then the recast
// diff mirroring RecastDiff's visuals ("You said" struck span -> arrow ->
// "The natural way" moss card). A light staged reveal on first mount
// (LearnShowcase key={storyId}s this component so switching stories restarts
// the stagger cleanly) — kept simple, no typed-in effect.

export function DemoTalk({ talk }: { talk: DemoTalkExchange }) {
  const t = useTranslations("landing");
  const [stage, setStage] = useState(0); // 0 = question, 1 = +reply, 2 = +recast

  useEffect(() => {
    const timers = [window.setTimeout(() => setStage(1), 450), window.setTimeout(() => setStage(2), 1100)];
    return () => timers.forEach(window.clearTimeout);
  }, []);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="bubble-in max-w-[85%] rounded-2xl rounded-tl-sm border border-[#DED8CF] bg-white p-3 text-[15px] text-[#2C2C24]">
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-[#6E6A5B]">
            {t("learnDemo.talk.partnerLabel")}
          </span>
          {talk.question}
        </div>
        {stage >= 1 && (
          <div className="bubble-in ml-auto max-w-[85%] rounded-2xl rounded-tr-sm border border-[#5D7052]/25 bg-[#5D7052]/8 p-3 text-[15px] text-[#2C2C24]">
            <span className="mb-1 block text-right text-[10px] font-bold uppercase tracking-[0.12em] text-[#6E6A5B]">
              {t("learnDemo.talk.youLabel")}
            </span>
            {talk.reply}
          </div>
        )}
      </div>

      {stage >= 2 && (
        <div className="bubble-in space-y-3">
          <div className="rounded-2xl border border-[#DED8CF]/70 bg-[#FEFEFA] p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">{t("learnDemo.talk.youSaid")}</p>
            <p className="m-0 mt-1 text-[1.02rem] leading-snug text-[#45403A]">
              {talk.recast.said.map((s, i) =>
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
            <HugeiconsIcon icon={ArrowDown01Icon} size={18} strokeWidth={2} className="text-[#8F5E35]" aria-hidden />
          </div>

          <div className="rounded-2xl border border-[#5D7052]/30 bg-[#5D7052]/8 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#5D7052]">{t("learnDemo.talk.naturalWay")}</p>
            <p className="m-0 mt-1 text-[1.02rem] font-semibold leading-snug text-[#2C2C24]">{talk.recast.natural}</p>
          </div>

          <p className="m-0 text-sm leading-snug text-[#45403A]">{talk.recast.note}</p>
        </div>
      )}
    </div>
  );
}
