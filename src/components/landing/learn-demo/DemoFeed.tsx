"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import { cn } from "@/lib/utils";
import type { ShowcaseStory } from "./demoData";

// The demo's Feed tab — a miniature of the real Learn portal page, section by
// section: the search bar (ExploreFeed's exact input — and it now REALLY
// searches: submit fires the guarded landing action which fetches + levels
// real news on the cheapest model, bank-cached), the solid-green topic chips,
// the "For you" band (HeroCard with the structural scrim + a rail of
// CompactStoryRows), then the "Latest" bordered list of ListRows. Markup and
// classes mirror src/components/learn/portal/* + ExploreFeed without importing
// them (the landing stays decoupled).

export type SearchState = "idle" | "searching" | "empty" | "failed";

export function DemoFeed({
  stories,
  activeId,
  searchState,
  onSelectTopic,
  onOpenArticle,
  onSearch,
}: {
  stories: ShowcaseStory[];
  activeId: string;
  searchState: SearchState;
  onSelectTopic: (id: string) => void;
  onOpenArticle: (id: string) => void;
  onSearch: (query: string) => void;
}) {
  const t = useTranslations("landing");
  const [query, setQuery] = useState("");
  const searching = searchState === "searching";

  const labelOf = (s: ShowcaseStory) =>
    s.topicLabel ?? t(`learnDemo.topics.${s.topicKey ?? "space"}`);

  const hero = stories.find((s) => s.id === activeId) ?? stories[0];
  const rail = stories.filter((s) => s.id !== hero.id).slice(0, 2);
  // One chip per distinct topic (the first story carries it).
  const chips = stories.filter(
    (s, i, arr) => arr.findIndex((o) => labelOf(o) === labelOf(s)) === i,
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length >= 2 && !searching) onSearch(q);
  };

  return (
    <div>
      {/* Search — the real feed's input (visual 1:1); Enter searches real news. */}
      <form onSubmit={submit} className="relative">
        {searching ? (
          <span
            aria-hidden
            className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin rounded-full border-2 border-[#DED8CF] border-t-[#5D7052]"
          />
        ) : (
          <HugeiconsIcon icon={Search01Icon}
            size={20} strokeWidth={2}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6E6A5B]"
            aria-hidden
          />
        )}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={searching}
          placeholder={t("learnDemo.searchPlaceholder")}
          aria-label={t("learnDemo.searchPlaceholder")}
          className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-3 pl-12 pr-4 text-[#2C2C24] outline-none transition-shadow placeholder:text-[#6E6A5B] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)] disabled:opacity-70"
        />
      </form>
      {searchState !== "idle" && (
        <p className="m-0 mt-2 text-[13px] font-medium text-[#65645C]">
          {searchState === "searching" && t("learnDemo.searching")}
          {searchState === "empty" && t("learnDemo.searchEmpty")}
          {searchState === "failed" && t("learnDemo.searchFailed")}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map((s) => {
          const isActive = labelOf(s) === labelOf(hero);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectTopic(s.id)}
              className={cn(
                "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                isActive
                  ? "border-[#5D7052] bg-[#5D7052] text-white"
                  : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50",
              )}
            >
              {labelOf(s)}
            </button>
          );
        })}
      </div>

      <div className={cn(searching && "opacity-60 transition-opacity")}>
        {/* "For you" band — hero + quick-scan rail, like the portal. */}
        <div className="mt-5">
          <SectionHeader title={t("learnDemo.forYou")} />
          {/* Bare fr/auto tracks floor at content min-width, and the rows' nowrap
              metas blow the track past the container at large Android font scales —
              minmax(0,…) caps it. */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-4">
            <HeroCard story={hero} category={labelOf(hero)} onOpen={() => onOpenArticle(hero.id)} />
            <div className="flex flex-col gap-3">
              {rail.map((s) => (
                <CompactStoryRow key={s.id} story={s} category={labelOf(s)} onOpen={() => onOpenArticle(s.id)} />
              ))}
            </div>
          </div>
        </div>

        {/* "Latest" — the portal's bordered list rows. */}
        <div className="mt-6">
          <SectionHeader title={t("learnDemo.latest")} />
          <div className="overflow-hidden rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] shadow-soft">
            <div className="divide-y divide-[#EDE8E1]">
              {stories.map((s) => (
                <ListRow key={s.id} story={s} category={labelOf(s)} onOpen={() => onOpenArticle(s.id)} />
              ))}
            </div>
          </div>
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

function Meta({ story, overlay = false, small = false }: { story: ShowcaseStory; overlay?: boolean; small?: boolean }) {
  const t = useTranslations("landing");
  const source = story.live ? story.source : t("learnDemo.demoByline");
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 font-medium",
        small ? "mt-1.5 text-xs" : "mt-2.5 text-[13px]",
        overlay ? "text-white/85" : "text-[#65645C]",
      )}
    >
      <span className="truncate">{source}</span>
      <span aria-hidden>·</span>
      <HugeiconsIcon icon={Clock01Icon} size={small ? 11 : 13} strokeWidth={2} aria-hidden className="flex-none" />
      <span className="whitespace-nowrap">{t("learnDemo.readTime", { minutes: story.minutes })}</span>
    </div>
  );
}

function Thumb({ story, className }: { story: ShowcaseStory; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !story.image) return null;
  return (
    <div className={cn("relative flex-none overflow-hidden bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- demo thumb; hides on error like the portal's Thumb */}
      <img
        src={story.image}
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
 *  gradient, so the text zone is dark on ANY image; a missing/failed image
 *  falls back to the ink panel with the headline below (never text-on-unknown). */
function HeroCard({ story, category, onOpen }: { story: ShowcaseStory; category: string; onOpen: () => void }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed || !story.image) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="hover-lift group flex w-full flex-col overflow-hidden rounded-[1.5rem] bg-[#2E2A22] text-left ring-1 ring-white/[0.07] transition-[transform,opacity] duration-100 active:scale-[0.99] active:opacity-90"
      >
        <div className="relative aspect-[16/9] w-full flex-none bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
        <div className="p-5">
          <span className="mb-2 inline-flex rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#D8D3C4]">
            {category}
          </span>
          <h3 className="line-clamp-3 font-display text-xl font-bold leading-snug text-[#F5F1E6] sm:text-2xl">{story.headline}</h3>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="hover-lift group relative block w-full overflow-hidden rounded-[1.5rem] bg-[#1C1915] text-left transition-[transform,opacity] duration-100 active:scale-[0.99] active:opacity-90 aspect-[16/10] sm:aspect-[16/9]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- demo photo; onError swaps the ink-panel fallback */}
      <img
        src={story.image}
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
        {/* Clamp mirrors the real portal HeroCard: live headlines can be 5+ lines
            and would overflow the aspect-ratio card. */}
        <h3 className="line-clamp-3 font-display text-[1.45rem] font-bold leading-tight text-white sm:text-[1.7rem] [text-shadow:0_1px_12px_rgba(0,0,0,0.35)]">
          {story.headline}
        </h3>
        <Meta story={story} overlay />
      </div>
    </button>
  );
}

/** Quick-scan rail row beside the hero (text left, thumb right). */
function CompactStoryRow({ story, category, onOpen }: { story: ShowcaseStory; category: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="hover-lift group flex w-full flex-1 items-center gap-3 rounded-[1.25rem] bg-[#FEFEFA] p-3.5 text-left shadow-soft transition-[transform,opacity] duration-100 active:scale-[0.98] active:opacity-90"
    >
      <div className="min-w-0 flex-1">
        <p className="mb-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">{category}</p>
        <h3 className="line-clamp-3 font-display text-[15px] font-bold leading-snug text-[#2C2C24]">{story.headline}</h3>
        <Meta story={story} small />
      </div>
      <Thumb story={story} className="h-[72px] w-[96px] rounded-xl" />
    </button>
  );
}

/** One "Latest" row inside the bordered list container (thumb left). */
function ListRow({ story, category, onOpen }: { story: ShowcaseStory; category: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-[#FBFAF4] active:bg-[#F5F1E6]"
    >
      <Thumb story={story} className="h-[64px] w-[88px] rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="mb-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">{category}</p>
        <h3 className="line-clamp-3 font-display text-[15px] font-bold leading-snug text-[#2C2C24]">{story.headline}</h3>
        <Meta story={story} small />
      </div>
    </button>
  );
}
