"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Clock, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type { DemoArticle, TopicKey } from "./demoData";

// The demo's Feed tab — a miniature of the real Learn portal page, section by
// section: the search bar (ExploreFeed's exact input), the solid-green topic
// chips, the "For you" band (HeroCard with the structural scrim + a rail of
// CompactStoryRows), then the "Latest" bordered list of ListRows. Markup and
// classes mirror src/components/learn/portal/* + ExploreFeed without importing
// them (the landing stays decoupled). The search input genuinely filters the
// Latest list; an empty result explains that the real app searches ANY topic.

export function DemoFeed({
  articles,
  activeId,
  onSelectTopic,
  onOpenArticle,
}: {
  articles: DemoArticle[];
  activeId: TopicKey;
  onSelectTopic: (id: TopicKey) => void;
  onOpenArticle: (id: TopicKey) => void;
}) {
  const t = useTranslations("landing");
  const [query, setQuery] = useState("");
  const hero = articles.find((a) => a.id === activeId) ?? articles[0];
  const rail = articles.filter((a) => a.id !== hero.id);

  const q = query.trim().toLowerCase();
  const latest = q ? articles.filter((a) => a.headline.toLowerCase().includes(q)) : articles;

  return (
    <div>
      {/* Search — the real feed's input (visual 1:1); here it filters the demo's
          Latest list, and the empty state explains the real any-topic search. */}
      <div className="relative">
        <MagnifyingGlass
          size={20}
          weight="bold"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A6A192]"
          aria-hidden
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("learnDemo.searchPlaceholder")}
          aria-label={t("learnDemo.searchPlaceholder")}
          className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-3 pl-12 pr-4 text-[#2C2C24] outline-none transition-shadow placeholder:text-[#A6A192] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)]"
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {articles.map((a) => {
          const isActive = a.id === activeId;
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectTopic(a.id)}
              className={cn(
                "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                isActive
                  ? "border-[#5D7052] bg-[#5D7052] text-white"
                  : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50",
              )}
            >
              {t(`learnDemo.topics.${a.topicKey}`)}
            </button>
          );
        })}
      </div>

      {/* "For you" band — hero + quick-scan rail, like the portal. */}
      <div className="mt-5">
        <SectionHeader title={t("learnDemo.forYou")} />
        <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4">
          <HeroCard article={hero} onOpen={() => onOpenArticle(hero.id)} />
          <div className="flex flex-col gap-3">
            {rail.map((a) => (
              <CompactStoryRow key={a.id} article={a} onOpen={() => onOpenArticle(a.id)} />
            ))}
          </div>
        </div>
      </div>

      {/* "Latest" — the portal's bordered list rows. */}
      <div className="mt-6">
        <SectionHeader title={t("learnDemo.latest")} />
        <div className="overflow-hidden rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] shadow-soft">
          {latest.length > 0 ? (
            <div className="divide-y divide-[#EDE8E1]">
              {latest.map((a) => (
                <ListRow key={a.id} article={a} onOpen={() => onOpenArticle(a.id)} />
              ))}
            </div>
          ) : (
            <p className="m-0 px-4 py-5 text-center text-sm text-[#65645C]">{t("learnDemo.searchEmpty")}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h4 className="font-display text-lg font-bold text-[#2C2C24] sm:text-xl">{title}</h4>
    </div>
  );
}

function Meta({ overlay = false, small = false }: { overlay?: boolean; small?: boolean }) {
  const t = useTranslations("landing");
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 font-medium",
        small ? "mt-1.5 text-xs" : "mt-2.5 text-[13px]",
        overlay ? "text-white/85" : "text-[#65645C]",
      )}
    >
      <span className="truncate">{t("learnDemo.demoByline")}</span>
      <span aria-hidden>·</span>
      <Clock size={small ? 11 : 13} weight="bold" aria-hidden className="flex-none" />
      <span className="whitespace-nowrap">{t("learnDemo.readTime")}</span>
    </div>
  );
}

function Thumb({ article, className }: { article: DemoArticle; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <div className={cn("relative flex-none overflow-hidden bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- demo thumb; hides on error like the portal's Thumb */}
      <img
        src={article.image}
        alt=""
        aria-hidden
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
      />
    </div>
  );
}

/** The featured hero — headline over the photo with the dim wash + bottom
 *  gradient, so the text zone is dark on ANY image; image failure falls back
 *  to the ink panel with the headline below (never text-on-unknown). */
function HeroCard({ article, onOpen }: { article: DemoArticle; onOpen: () => void }) {
  const t = useTranslations("landing");
  const [imgFailed, setImgFailed] = useState(false);
  const category = t(`learnDemo.topics.${article.topicKey}`);

  if (imgFailed) {
    return (
      <button
        type="button"
        data-ld-target="feed-card"
        onClick={onOpen}
        className="hover-lift group flex w-full flex-col overflow-hidden rounded-[1.5rem] bg-[#2E2A22] text-left ring-1 ring-white/[0.07] transition-[transform,opacity] duration-100 active:scale-[0.99] active:opacity-90"
      >
        <div className="relative aspect-[16/9] w-full flex-none bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
        <div className="p-5">
          <span className="mb-2 inline-flex rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#D8D3C4]">
            {category}
          </span>
          <h3 className="font-display text-xl font-bold leading-snug text-[#F5F1E6] sm:text-2xl">{article.headline}</h3>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-ld-target="feed-card"
      onClick={onOpen}
      className="hover-lift group relative block w-full overflow-hidden rounded-[1.5rem] bg-[#1C1915] text-left transition-[transform,opacity] duration-100 active:scale-[0.99] active:opacity-90 aspect-[16/10] sm:aspect-[16/9]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- demo photo; onError swaps the ink-panel fallback */}
      <img
        src={article.image}
        alt=""
        aria-hidden
        onError={() => setImgFailed(true)}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
      {/* Dim wash + bottom gradient: the headline zone is dark on ANY photo. */}
      <div className="absolute inset-0 bg-black/25" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-4/5 bg-gradient-to-t from-black/85 via-black/45 to-transparent" aria-hidden />

      <span className="absolute left-4 top-4 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#2C2C24]">
        {category}
      </span>

      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <h3 className="font-display text-[1.45rem] font-bold leading-tight text-white sm:text-[1.7rem] [text-shadow:0_1px_12px_rgba(0,0,0,0.35)]">
          {article.headline}
        </h3>
        <Meta overlay />
      </div>
    </button>
  );
}

/** Quick-scan rail row beside the hero (text left, thumb right). */
function CompactStoryRow({ article, onOpen }: { article: DemoArticle; onOpen: () => void }) {
  const t = useTranslations("landing");
  const category = t(`learnDemo.topics.${article.topicKey}`);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="hover-lift group flex w-full flex-1 items-center gap-3 rounded-[1.25rem] bg-[#FEFEFA] p-3.5 text-left shadow-soft transition-[transform,opacity] duration-100 active:scale-[0.98] active:opacity-90"
    >
      <div className="min-w-0 flex-1">
        <p className="mb-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">{category}</p>
        <h3 className="font-display text-[15px] font-bold leading-snug text-[#2C2C24]">{article.headline}</h3>
        <Meta small />
      </div>
      <Thumb article={article} className="h-[72px] w-[96px] rounded-xl" />
    </button>
  );
}

/** One "Latest" row inside the bordered list container (thumb left). */
function ListRow({ article, onOpen }: { article: DemoArticle; onOpen: () => void }) {
  const t = useTranslations("landing");
  const category = t(`learnDemo.topics.${article.topicKey}`);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-[#FBFAF4] active:bg-[#F5F1E6]"
    >
      <Thumb article={article} className="h-[64px] w-[88px] rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="mb-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">{category}</p>
        <h3 className="font-display text-[15px] font-bold leading-snug text-[#2C2C24]">{article.headline}</h3>
        <Meta small />
      </div>
    </button>
  );
}
