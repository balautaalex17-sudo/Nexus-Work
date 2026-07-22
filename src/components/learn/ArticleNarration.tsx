"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import VolumeHighIcon from "@hugeicons/core-free-icons/VolumeHighIcon";
import CircleArrowReload02Icon from "@hugeicons/core-free-icons/CircleArrowReload02Icon";
import { prepareArticleAudioAction } from "@/actions/articleAudio";
import { SequencePlayer } from "@/components/exercises/listeningAudio";

type NarrationStatus = "idle" | "preparing" | "playable" | "ready" | "partial" | "failed";

export function ArticleNarration({ articleId }: { articleId: string }) {
  const t = useTranslations("learn.reader");
  const [status, setStatus] = useState<NarrationStatus>("idle");
  const [lineKeys, setLineKeys] = useState<string[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});

  const prepare = useCallback(async () => {
    setStatus("preparing");
    const first = await prepareArticleAudioAction({ articleId, scope: "first" }).catch(() => null);
    if (!first?.ok) {
      setStatus("failed");
      return;
    }

    setLineKeys(first.lineKeys);
    setUrls(first.urls);
    if (first.pending.length === 0) {
      setStatus(first.failed.length > 0 ? "partial" : "ready");
      return;
    }

    setStatus("playable");
    const rest = await prepareArticleAudioAction({ articleId, scope: "remaining" }).catch(() => null);
    if (!rest?.ok) {
      setStatus("partial");
      return;
    }
    setUrls((current) => ({ ...current, ...rest.urls }));
    setStatus(rest.failed.length > 0 ? "partial" : "ready");
  }, [articleId]);

  if (status === "idle") {
    return (
      <button
        type="button"
        onClick={() => void prepare()}
        className="mt-4 flex min-h-11 items-center gap-2 rounded-lg border border-[#DED8CF] px-3.5 text-sm font-bold text-[#5D7052] transition-colors hover:border-[#5D7052] hover:bg-[#5D7052]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 motion-reduce:transition-none"
      >
        <HugeiconsIcon icon={VolumeHighIcon} size={18} strokeWidth={2} aria-hidden />
        {t("listenToArticle")}
      </button>
    );
  }

  if (status === "preparing") {
    return (
      <p aria-live="polite" className="mt-4 flex min-h-11 items-center gap-2 text-sm font-semibold text-[#676256]">
        <span className="audio-spinner" aria-hidden="true" />
        {t("narrationPreparing")}
      </p>
    );
  }

  if (status === "failed") {
    return (
      <div className="mt-4 flex flex-wrap items-center gap-3" role="alert">
        <span className="text-sm font-semibold text-[#676256]">{t("narrationUnavailable")}</span>
        <button
          type="button"
          onClick={() => void prepare()}
          className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold text-[#5D7052] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052]"
        >
          <HugeiconsIcon icon={CircleArrowReload02Icon} size={17} strokeWidth={2} aria-hidden />
          {t("narrationRetry")}
        </button>
      </div>
    );
  }

  return (
    <div className="mt-4" aria-live="polite">
      <SequencePlayer lineKeys={lineKeys} urls={urls} warming={status === "playable"} />
      {status === "playable" && (
        <p className="mt-2 text-xs font-semibold text-[#676256]">{t("narrationPreparingRest")}</p>
      )}
      {status === "partial" && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#8F5E35]">{t("narrationPartial")}</span>
          <button
            type="button"
            onClick={() => void prepare()}
            className="min-h-11 rounded-lg px-2 text-xs font-bold text-[#5D7052] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052]"
          >
            {t("narrationRetry")}
          </button>
        </div>
      )}
    </div>
  );
}
