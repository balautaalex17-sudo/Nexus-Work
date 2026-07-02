"use client";

import { useTranslations } from "next-intl";
import type { TheoryListItem, TheoryTopicId } from "@/lib/teaching/theory/types";
import type { LearnLangCode } from "@/lib/teaching/language";
import { LearnSectionTabs, type SectionItem } from "./LearnSectionTabs";
import { TheoryBody } from "./TheoryBody";

// The standalone Theory route (/learn/theory) — header + the shared section nav
// (all links here, so you can jump back to the feed's Discover/Vocabulary tabs) +
// the shared TheoryBody. The Learn feed renders the SAME TheoryBody in-page as its
// "Theory" tab, so switching there is instant (no navigation); this route is the
// deep-link / back-from-an-entry surface. Header shape matches the feed (eyebrow +
// h1, no lede) so the tab control sits at the same spot across both.

export function TheoryList({
  items,
  topics,
  lang = "en",
}: {
  items: TheoryListItem[];
  topics: TheoryTopicId[];
  lang?: LearnLangCode;
}) {
  const t = useTranslations("learn");

  const sectionItems: SectionItem[] = [
    { key: "discover", label: t("theory.tabDiscover"), href: "/learn" },
    { key: "vocab", label: t("theory.tabVocabulary"), href: "/learn?tab=vocab" },
    { key: "theory", label: t("theory.tabTheory"), href: "/learn/theory" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">{t("theory.eyebrow")}</p>
        <h1 className="font-display text-xl font-bold leading-tight text-[#2C2C24] sm:text-[var(--text-2xl)]">
          {t("theory.title")}
        </h1>
      </div>

      <LearnSectionTabs active="theory" items={sectionItems} />

      <TheoryBody items={items} topics={topics} lang={lang} />
    </div>
  );
}
