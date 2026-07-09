"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { DemoArticle, TopicKey } from "./demoData";

// The demo's Feed tab: topic chips + the active topic's card. House rule
// mirrored from the real Learn feed (StoryCard): image on top, headline on
// its own solid panel below — never text over the photo.

export function DemoFeed({
  articles,
  activeId,
  onSelectTopic,
  onOpenArticle,
}: {
  articles: DemoArticle[];
  activeId: TopicKey;
  onSelectTopic: (id: TopicKey) => void;
  onOpenArticle: () => void;
}) {
  const t = useTranslations("landing");
  const active = articles.find((a) => a.id === activeId) ?? articles[0];

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {articles.map((a) => {
          const isActive = a.id === activeId;
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectTopic(a.id)}
              className={cn(
                "whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
                isActive ? "border-[#5D7052] bg-[#5D7052]/10 text-[#3f4d38]" : "border-[#DED8CF] text-[#65645C] hover:text-[#2C2C24]",
              )}
            >
              {t(`learnDemo.topics.${a.topicKey}`)}
            </button>
          );
        })}
      </div>

      <ArticleCard article={active} onOpen={onOpenArticle} />
    </div>
  );
}

function ArticleCard({ article, onOpen }: { article: DemoArticle; onOpen: () => void }) {
  const t = useTranslations("landing");
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = !imgFailed;

  return (
    <button
      type="button"
      data-ld-target="feed-card"
      onClick={onOpen}
      className="hover-lift group block w-full overflow-hidden rounded-[1.25rem] bg-[#FEFEFA] text-left shadow-soft transition-[transform,opacity] duration-100 active:scale-[0.98] active:opacity-90"
    >
      <div className="relative aspect-[16/10] w-full bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]">
        {showImg ? (
          // eslint-disable-next-line @next/next/no-img-element -- decorative demo photo, onError swaps a gradient
          <img
            src={article.image}
            alt=""
            aria-hidden
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
        )}
      </div>
      <div className="p-4">
        <div className="mb-1 flex items-center gap-2">
          <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">
            {t("learnDemo.level")}
          </span>
          <span className="text-[11px] font-semibold text-[#A6A192]">{t("learnDemo.demoByline")}</span>
        </div>
        <h3 className="font-display text-[1.05rem] font-bold leading-snug text-[#2C2C24]">{article.headline}</h3>
      </div>
    </button>
  );
}
