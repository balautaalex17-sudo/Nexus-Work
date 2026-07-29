// Fresh-content marquee — makes the core differentiator visceral: every paper is
// generated fresh, so there's nothing to memorize. A slow horizontal band of
// illustrative passage TOPICS (true to what the generator produces — not fake
// quotes or stats). The track is the list duplicated and shifted -50% in a
// seamless linear loop (CSS), paused on hover; reduced-motion freezes it to a
// static row. This component lives inside the deferred client-only landing
// tail, so it reads the already-provided client message catalog.

"use client";

import { useTranslations } from "next-intl";

const TITLE_KEYS = [
  "marquee.title1",
  "marquee.title2",
  "marquee.title3",
  "marquee.title4",
  "marquee.title5",
  "marquee.title6",
  "marquee.title7",
  "marquee.title8",
  "marquee.title9",
  "marquee.title10",
] as const;

function Row({ titles }: { titles: string[] }) {
  return (
    <>
      {titles.map((t, i) => (
        <span
          key={i}
          className="mx-3 inline-flex items-center gap-3 whitespace-nowrap rounded-full border border-[#E6DCCD] bg-[#FFFDF8] px-5 py-2.5 text-[14px] font-medium text-[#5C5C50]"
        >
          <span className="h-1.5 w-1.5 flex-none rounded-full bg-[#8F5E35]" aria-hidden />
          {t}
        </span>
      ))}
    </>
  );
}

export function FreshMarquee() {
  const t = useTranslations("landing");
  const titles = TITLE_KEYS.map((k) => t(k));
  return (
    <div
      className="marquee-mask relative overflow-hidden py-1"
      style={{
        maskImage: "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)",
        WebkitMaskImage: "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)",
      }}
    >
      <div className="marquee-track" aria-hidden>
        {/* Two identical copies so the -50% shift loops seamlessly. */}
        <Row titles={titles} />
        <Row titles={titles} />
      </div>
    </div>
  );
}
