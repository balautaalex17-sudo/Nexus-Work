import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { Section } from "@/components/ui/Section";

// Shown while a freshly-opened article is being leveled by the model (~5-12s).
// A content-shaped skeleton that mirrors ArticleReader's EXACT geometry — same
// Section, 720px column, chip row, byline, 16:9 image frame, body rhythm and
// 320px sidebar — so the real article cross-fades in with no layout shift. Warm
// paper tones (never cold grey) + a gentle parchment sheen in the image frame;
// the clay eyebrow caption (reusing the shared loader's `.status-word` voice) is
// the one honest "what's happening" signal. No mascot on this surface (chosen
// 2026-07-03: an anticipatory "typesetting a known page" wait reads calmest as a
// pure editorial skeleton; the eyebrow voice carries the brand).

// A group of paragraph-shaped bars with a gentle top-to-bottom pulse cascade.
function SkeletonLines({ widths, barClass, baseDelay }: { widths: string[]; barClass: string; baseDelay: number }) {
  return (
    <div className="space-y-3">
      {widths.map((w, i) => (
        <div key={i} className={barClass} style={{ width: w, animationDelay: `${baseDelay + i * 60}ms` }} />
      ))}
    </div>
  );
}

const LEDE_BAR = "h-4 animate-pulse rounded bg-[#E6DCCD]/60";
const BODY_BAR = "h-3.5 animate-pulse rounded bg-[#E6DCCD]/55";

export default async function Loading() {
  const t = await getTranslations("learn");
  return (
    <Section maxWidth="xl" className="!pt-4 pb-12">
      <span className="sr-only" role="status">
        {t("reader.loadingScreenReader")}
      </span>

      {/* Real, functional escape hatch — needs no article data. */}
      <Link href="/learn" className="begin-button !px-5 !py-2 !text-xs">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("reader.backToFeedLink")}
      </Link>

      <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="max-w-[720px]" aria-hidden>
          {/* Chips (topic + level) — real pill shapes, pending labels. */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#5D7052]/12 px-3.5 py-1.5">
              <span className="block h-3 w-16 animate-pulse rounded-full bg-[#5D7052]/25" />
            </span>
            <span className="rounded-full border border-[#DED8CF] bg-[#fdfcf8] px-3.5 py-1.5">
              <span className="block h-3 w-10 animate-pulse rounded-full bg-[#E6DCCD]" />
            </span>
          </div>

          {/* Headline — two rag-width bars at the real Fraunces height. */}
          <div className="mt-4 space-y-2.5">
            <div className="h-8 w-[95%] animate-pulse rounded bg-[#E6DCCD]/70 sm:h-9" />
            <div className="h-8 w-[62%] animate-pulse rounded bg-[#E6DCCD]/70 sm:h-9" style={{ animationDelay: "80ms" }} />
          </div>

          {/* Byline — avatar + source/date/read-time + save-button shape. */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-[#5D7052]/12" />
              <span className="h-3.5 w-24 animate-pulse rounded bg-[#E6DCCD]/70" />
              <span aria-hidden className="text-[#DED8CF]">
                ·
              </span>
              <span className="h-3 w-20 animate-pulse rounded bg-[#E6DCCD]/60" />
              <span aria-hidden className="text-[#DED8CF]">
                ·
              </span>
              <span className="h-3 w-14 animate-pulse rounded bg-[#E6DCCD]/60" />
            </div>
            <span className="inline-flex items-center rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-3.5 py-2">
              <span className="h-3 w-12 animate-pulse rounded-full bg-[#E6DCCD]" />
            </span>
          </div>

          {/* Image frame — the real 16:9 ring-inset box, warm parchment + sheen. */}
          <div className="mt-5">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[1.5rem] bg-[linear-gradient(135deg,#F1E9DB,#E6DCCD)] ring-1 ring-inset ring-black/[0.06]">
              <span className="skeleton-sheen" aria-hidden />
            </div>
            {/* Honest status caption in the shared loader's eyebrow voice. */}
            <div className="status-word mt-3">
              <span className="status-label">{t("reader.preparingCaption")}</span>
              <span className="status-dot" />
              <span className="status-dot" />
              <span className="status-dot" />
            </div>
          </div>

          {/* Body — lede then two paragraph groups, rag-width. */}
          <div className="mt-6 space-y-6">
            <SkeletonLines widths={["100%", "97%", "84%"]} barClass={LEDE_BAR} baseDelay={120} />
            <SkeletonLines widths={["100%", "95%", "98%", "90%", "58%"]} barClass={BODY_BAR} baseDelay={220} />
            <SkeletonLines widths={["100%", "92%", "97%", "63%"]} barClass={BODY_BAR} baseDelay={420} />
          </div>
        </div>

        {/* Sidebar (desktop only) — related + in-brief card shells. */}
        <aside className="mt-6 hidden space-y-4 opacity-80 lg:mt-0 lg:block" aria-hidden>
          <div className="space-y-3 rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-4">
            <div className="h-3 w-24 animate-pulse rounded bg-[#E6DCCD]/70" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="h-12 w-12 shrink-0 animate-pulse rounded-lg bg-[#E6DCCD]/60" style={{ animationDelay: `${i * 70}ms` }} />
                <span className="flex-1 space-y-1.5">
                  <span className="block h-3 w-full animate-pulse rounded bg-[#E6DCCD]/60" style={{ animationDelay: `${i * 70}ms` }} />
                  <span className="block h-3 w-2/3 animate-pulse rounded bg-[#E6DCCD]/50" style={{ animationDelay: `${i * 70 + 40}ms` }} />
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-4">
            <div className="h-3 w-20 animate-pulse rounded bg-[#E6DCCD]/70" />
            {["100%", "88%", "94%", "70%"].map((w, i) => (
              <div key={i} className="h-3 animate-pulse rounded bg-[#E6DCCD]/50" style={{ width: w, animationDelay: `${i * 60}ms` }} />
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              {["h-6 w-14", "h-6 w-16", "h-6 w-12"].map((c, i) => (
                <span key={i} className={`${c} animate-pulse rounded-full bg-[#E6DCCD]/50`} />
              ))}
            </div>
          </div>
        </aside>
      </div>
    </Section>
  );
}
