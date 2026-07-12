"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Share08Icon from "@hugeicons/core-free-icons/Share08Icon";
import Facebook02Icon from "@hugeicons/core-free-icons/Facebook02Icon";
import Link01Icon from "@hugeicons/core-free-icons/Link01Icon";
import ThumbsDownIcon from "@hugeicons/core-free-icons/ThumbsDownIcon";
import ThumbsUpIcon from "@hugeicons/core-free-icons/ThumbsUpIcon";
import NewTwitterIcon from "@hugeicons/core-free-icons/NewTwitterIcon";
import { cn } from "@/lib/utils";

// Stateless — no server call, no persistence (deliberate plan decision: the
// feed personalization-from-votes loop is deferred beyond this redesign).

export function FeedbackShareRow({
  sourceUrl,
  title,
}: {
  sourceUrl: string | null;
  title: string;
}) {
  const t = useTranslations("learn");
  const [voted, setVoted] = useState(false);
  const [nativeShare, setNativeShare] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setNativeShare(typeof navigator !== "undefined" && "share" in navigator);
  }, []);

  const shareUrl = sourceUrl ?? "";

  const copyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard permission denied or unavailable — silently no-op.
    }
  };

  const nativeShareNow = async () => {
    if (!shareUrl) return;
    try {
      await navigator.share({ title, url: shareUrl });
    } catch {
      // User cancelled the share sheet — no error state needed.
    }
  };

  const encoded = encodeURIComponent(shareUrl);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#DED8CF] pt-5">
      <div className="flex items-center gap-3">
        {voted ? (
          <p className="text-sm font-bold text-[#5D7052]">{t("reader.thanksFeedback")}</p>
        ) : (
          <>
            <p className="text-sm text-[#65645C]">{t("reader.didYouLike")}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVoted(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-3 py-1.5 text-xs font-bold text-[#45403A] transition-colors hover:border-[#5D7052]/40 hover:text-[#5D7052] active:scale-[0.98]"
              >
                <HugeiconsIcon icon={ThumbsUpIcon} size={13} strokeWidth={2} aria-hidden />
                {t("reader.yes")}
              </button>
              <button
                type="button"
                onClick={() => setVoted(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-3 py-1.5 text-xs font-bold text-[#45403A] transition-colors hover:border-[#5D7052]/40 hover:text-[#5D7052] active:scale-[0.98]"
              >
                <HugeiconsIcon icon={ThumbsDownIcon} size={13} strokeWidth={2} aria-hidden />
                {t("reader.no")}
              </button>
            </div>
          </>
        )}
      </div>

      {sourceUrl && (
        <div className="flex items-center gap-2.5">
          <span className="hidden text-sm text-[#65645C] sm:inline">{t("reader.shareArticle")}</span>
          <div className="flex items-center gap-1.5">
            {nativeShare && (
              <button
                type="button"
                onClick={nativeShareNow}
                aria-label={t("reader.shareArticle")}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] transition-colors hover:border-[#5D7052]/40 hover:text-[#5D7052] active:scale-[0.95]"
              >
                <HugeiconsIcon icon={Share08Icon} size={15} strokeWidth={2} aria-hidden />
              </button>
            )}
            <button
              type="button"
              onClick={copyLink}
              aria-label={t("reader.copyLink")}
              title={copied ? t("reader.linkCopied") : t("reader.copyLink")}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border transition-colors active:scale-[0.95]",
                copied
                  ? "border-[#5D7052]/30 bg-[#5D7052]/10 text-[#5D7052]"
                  : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/40 hover:text-[#5D7052]",
              )}
            >
              <HugeiconsIcon icon={Link01Icon} size={15} strokeWidth={2} aria-hidden />
            </button>
            <a
              href={`https://twitter.com/intent/tweet?url=${encoded}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("reader.shareOnX")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] transition-colors hover:border-[#5D7052]/40 hover:text-[#5D7052] active:scale-[0.95]"
            >
              <HugeiconsIcon icon={NewTwitterIcon} size={15} strokeWidth={2} aria-hidden />
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encoded}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("reader.shareOnFacebook")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] transition-colors hover:border-[#5D7052]/40 hover:text-[#5D7052] active:scale-[0.95]"
            >
              <HugeiconsIcon icon={Facebook02Icon} size={15} strokeWidth={2} aria-hidden />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
