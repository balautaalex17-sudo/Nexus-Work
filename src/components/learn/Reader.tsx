"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Bookmark01Icon from "@hugeicons/core-free-icons/Bookmark01Icon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { cn } from "@/lib/utils";
import { reader, type WordStatus } from "@/lib/teaching/stub";

// The clickable reader (S3 input, §3c). Tap any underlined word → an instant L1
// gloss + save; words render subtly by status (new / learning / known). Gloss on
// TAP, never pre-taught. Stub glossary until the graph powers real coverage.

export function Reader({ onDone }: { onDone: () => void }) {
  const t = useTranslations("learn");
  const statusLabel: Record<WordStatus, string> = {
    new: t("reader.statusNew"),
    learning: t("reader.statusLearning"),
    known: t("reader.statusKnown"),
  };
  const [active, setActive] = useState<string | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());

  const tokenize = (para: string, pi: number) =>
    para.split(/(\s+)/).map((tok, i) => {
      const key = tok.toLowerCase().replace(/[^a-z']/g, "");
      const entry = reader.glossary[key];
      if (!entry) return <span key={i}>{tok}</span>;

      const id = `${pi}-${i}`;
      const isSaved = saved.has(key);
      const open = active === id;

      return (
        <span key={i} className="relative inline-block">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActive(open ? null : id);
            }}
            className={cn(
              "reader-word",
              entry.status === "new" && "border-b-2 border-[#8F5E35]/70",
              entry.status === "learning" && "border-b-2 border-dotted border-[#5D7052]/80",
              isSaved && "bg-[#5D7052]/12",
            )}
          >
            {tok}
          </button>

          {open && (
            <span className="bubble-in absolute left-1/2 top-full z-20 mt-1.5 w-44 -translate-x-1/2 rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-3 text-left shadow-float">
              <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">
                {statusLabel[entry.status]}
              </span>
              <span className="block font-display text-base font-bold text-[#2C2C24]">{entry.gloss}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSaved((s) => new Set(s).add(key));
                }}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#5D7052]"
              >
                {isSaved ? (
                  <>
                    <HugeiconsIcon icon={Tick01Icon} size={13} strokeWidth={2} /> {t("reader.saved")}
                  </>
                ) : (
                  <>
                    <HugeiconsIcon icon={Bookmark01Icon} size={13} strokeWidth={2} /> {t("reader.saveWord")}
                  </>
                )}
              </button>
            </span>
          )}
        </span>
      );
    });

  return (
    <div onClick={() => setActive(null)}>
      <p className="eyebrow">{t("reader.eyebrow")}</p>
      <h2 className="font-display text-2xl font-bold text-[#2C2C24]">{reader.title}</h2>

      <div className="mt-3 space-y-4 font-display text-[1.12rem] leading-[1.9] text-[#2C2C24]">
        {reader.paragraphs.map((p, pi) => (
          <p key={pi} className="m-0">
            {tokenize(p, pi)}
          </p>
        ))}
      </div>

      <p className="mt-4 text-sm text-[#676256]">{t("reader.tapHintUnderlined")}</p>

      <button type="button" className="submit-btn mt-5" onClick={onDone}>
        {t("reader.continue")}
      </button>
    </div>
  );
}
