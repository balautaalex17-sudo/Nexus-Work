"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Share08Icon from "@hugeicons/core-free-icons/Share08Icon";
import Facebook02Icon from "@hugeicons/core-free-icons/Facebook02Icon";
import Link01Icon from "@hugeicons/core-free-icons/Link01Icon";
import NewTwitterIcon from "@hugeicons/core-free-icons/NewTwitterIcon";
import { submitArticleFeedbackAction } from "@/actions/teaching";
import type { ArticleFeedbackKind } from "@/lib/teaching/articleProfiles";
import { ARTICLE_PROFILE_REVISION_KEY } from "@/lib/teaching/clientProfileRevision";
import { cn } from "@/lib/utils";

export function FeedbackShareRow({
  articleId,
  sourceUrl,
  title,
}: {
  articleId: string;
  sourceUrl: string | null;
  title: string;
}) {
  const t = useTranslations("learn");
  const [feedbackState, setFeedbackState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [selectedFeedback, setSelectedFeedback] = useState<ArticleFeedbackKind | null>(null);
  const [nativeShare, setNativeShare] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setNativeShare(typeof navigator !== "undefined" && "share" in navigator);
  }, []);

  const shareUrl = sourceUrl ?? "";
  const encoded = encodeURIComponent(shareUrl);

  const sendFeedback = async (feedback: ArticleFeedbackKind) => {
    if (feedbackState === "saving" || feedbackState === "saved") return;
    setSelectedFeedback(feedback);
    setFeedbackState("saving");
    const result = await submitArticleFeedbackAction({ articleId, feedback });
    if ("error" in result) {
      setFeedbackState("error");
      return;
    }
    setFeedbackState("saved");
    try {
      sessionStorage.setItem(ARTICLE_PROFILE_REVISION_KEY, String(Date.now()));
    } catch {
      /* sessionStorage unavailable */
    }
  };

  const copyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* Clipboard permission denied or unavailable. */
    }
  };

  const nativeShareNow = async () => {
    if (!shareUrl) return;
    try {
      await navigator.share({ title, url: shareUrl });
    } catch {
      /* The user cancelled the share sheet. */
    }
  };

  const feedbackOptions: { value: ArticleFeedbackKind; label: string }[] = [
    { value: "too_short", label: t("reader.tooShort") },
    { value: "too_long", label: t("reader.tooLong") },
    { value: "too_easy", label: t("reader.tooEasy") },
    { value: "too_difficult", label: t("reader.tooDifficult") },
  ];

  return (
    <div className="flex flex-col items-stretch gap-4 border-t border-[#DED8CF] pt-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        {feedbackState === "saved" ? (
          <p className="text-sm font-bold text-[#5D7052]">{t("reader.thanksFeedback")}</p>
        ) : (
          <div>
            <p className="text-sm font-semibold text-[#45403A]">{t("reader.feedbackPrompt")}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {feedbackOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  disabled={feedbackState === "saving"}
                  onClick={() => void sendFeedback(option.value)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-center text-xs font-bold transition-colors active:scale-[0.98] disabled:cursor-wait disabled:opacity-60",
                    selectedFeedback === option.value && feedbackState === "saving"
                      ? "border-[#5D7052] bg-[#5D7052] text-white"
                      : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50 hover:text-[#5D7052]",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {feedbackState === "error" && (
              <p className="mt-2 text-xs font-semibold text-[#9B4A3D]">{t("reader.feedbackError")}</p>
            )}
          </div>
        )}
      </div>

      {sourceUrl && (
        <div className="flex items-center justify-between gap-2.5 sm:justify-start">
          <span className="text-sm text-[#65645C]">{t("reader.shareArticle")}</span>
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
