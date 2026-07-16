"use client";

import { useTranslations } from "next-intl";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import Bookmark01Icon from "@hugeicons/core-free-icons/Bookmark01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { WordDetails } from "@/components/learn/WordDetails";
import type { WordEntry } from "@/lib/teaching/wordDetails";
import { cn } from "@/lib/utils";

export function WordDetailsPopover({
  id,
  word,
  entry,
  quickGloss,
  sentence,
  saved,
  statusLabel,
  loading,
  failed,
  saving = false,
  onSave,
  onRetry,
  onDismiss,
}: {
  id: string;
  word: string;
  entry?: WordEntry | null;
  quickGloss?: string;
  sentence: string;
  saved: boolean;
  statusLabel: string;
  loading: boolean;
  failed: boolean;
  saving?: boolean;
  onSave: () => void;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const t = useTranslations("learn.wordDetails");

  const dismissAndRestoreFocus = () => {
    const trigger = document.querySelector<HTMLElement>(`[aria-controls="${id}"]`);
    onDismiss();
    window.requestAnimationFrame(() => trigger?.focus());
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("close")}
        onClick={dismissAndRestoreFocus}
        className="fixed inset-0 z-40 bg-[#2C2C24]/15 lg:hidden"
      />
      <span
        id={id}
        role="dialog"
        aria-label={t("detailsFor", { word })}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            dismissAndRestoreFocus();
          }
        }}
        className={cn(
          "bubble-in fixed inset-x-3 bottom-3 z-50 max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-4 text-left shadow-float motion-reduce:animate-none",
          "lg:inset-x-auto lg:bottom-auto lg:right-6 lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:w-[22rem]",
        )}
      >
        <span className="flex justify-end">
          <button
            type="button"
            aria-label={t("close")}
            onClick={dismissAndRestoreFocus}
            className="-mr-2 -mt-2 inline-flex size-11 items-center justify-center rounded-full text-[#6E6A5B] transition-colors hover:bg-[#F0EBE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] motion-reduce:transition-none"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} aria-hidden />
          </button>
        </span>
        <WordDetails
          word={word}
          entry={entry}
          quickGloss={quickGloss}
          sentence={sentence}
          statusLabel={statusLabel}
          loading={loading}
          compact
        />
        <span className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#DED8CF] pt-3">
          <button
            type="button"
            onClick={onSave}
            disabled={saved || saving}
            data-tour="learn-save"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] disabled:cursor-default disabled:opacity-75 motion-reduce:transition-none"
          >
            {saved ? (
              <><HugeiconsIcon icon={Tick01Icon} size={14} strokeWidth={2} aria-hidden /> {t("saved")}</>
            ) : (
              <><HugeiconsIcon icon={Bookmark01Icon} size={14} strokeWidth={2} aria-hidden /> {saving ? t("saving") : t("save")}</>
            )}
          </button>
          {failed && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 rounded-full px-3 text-xs font-bold text-[#6E6A5B] transition-colors hover:bg-[#F0EBE5] hover:text-[#45403A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] motion-reduce:transition-none"
            >
              {t("retry")}
            </button>
          )}
        </span>
      </span>
    </>,
    document.body,
  );
}
