"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import Bookmark01Icon from "@hugeicons/core-free-icons/Bookmark01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { WordDetails } from "@/components/learn/WordDetails";
import { wordPopoverPosition, type WordPopoverPosition } from "@/components/learn/wordPopoverPosition";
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
  translationLoading = false,
  translationFailed = false,
  loading,
  failed,
  saving = false,
  onSave,
  onRequestDetails,
  onRetryTranslation,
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
  translationLoading?: boolean;
  translationFailed?: boolean;
  loading: boolean;
  failed: boolean;
  saving?: boolean;
  onSave: () => void;
  onRequestDetails: () => void;
  onRetryTranslation?: () => void;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const t = useTranslations("learn.wordDetails");
  const panelRef = useRef<HTMLDivElement>(null);
  const [desktopPosition, setDesktopPosition] = useState<WordPopoverPosition | null>(null);

  useLayoutEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const panel = panelRef.current;
    if (!panel) return;
    let animationFrame = 0;

    const updatePosition = () => {
      if (!desktopQuery.matches) {
        setDesktopPosition(null);
        return;
      }

      const trigger = document.querySelector<HTMLElement>(`[aria-controls="${id}"]`);
      if (!trigger) return;

      const nextPosition = wordPopoverPosition(
        trigger.getBoundingClientRect(),
        { width: panel.offsetWidth, height: panel.offsetHeight },
        { width: document.documentElement.clientWidth, height: window.innerHeight },
      );

      setDesktopPosition((current) =>
        current?.left === nextPosition.left &&
        current.top === nextPosition.top &&
        current.side === nextPosition.side
          ? current
          : nextPosition,
      );
    };

    const schedulePositionUpdate = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(updatePosition);
    };

    updatePosition();
    window.addEventListener("resize", schedulePositionUpdate);
    window.addEventListener("scroll", schedulePositionUpdate, true);
    window.visualViewport?.addEventListener("resize", schedulePositionUpdate);
    desktopQuery.addEventListener("change", schedulePositionUpdate);

    const resizeObserver = new ResizeObserver(schedulePositionUpdate);
    resizeObserver.observe(panel);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", schedulePositionUpdate);
      window.removeEventListener("scroll", schedulePositionUpdate, true);
      window.visualViewport?.removeEventListener("resize", schedulePositionUpdate);
      desktopQuery.removeEventListener("change", schedulePositionUpdate);
      resizeObserver.disconnect();
    };
  }, [id]);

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
      <div
        ref={panelRef}
        id={id}
        data-side={desktopPosition?.side}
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
          "bubble-in fixed inset-x-3 bottom-3 z-50 max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-4 text-left shadow-[0_4px_8px_rgba(44,44,36,0.08)] motion-reduce:animate-none",
          "lg:inset-x-auto lg:bottom-auto lg:right-6 lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:w-[22rem]",
          desktopPosition && "lg:left-[var(--word-panel-left)] lg:right-auto lg:top-[var(--word-panel-top)]",
        )}
        style={
          desktopPosition
            ? ({
                "--word-panel-left": `${desktopPosition.left}px`,
                "--word-panel-top": `${desktopPosition.top}px`,
              } as CSSProperties)
            : undefined
        }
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
          translationLoading={translationLoading}
          translationFailed={translationFailed}
          loading={loading}
          failed={failed}
          onRequestDetails={onRequestDetails}
          onRetryTranslation={onRetryTranslation}
          onRetry={onRetry}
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
        </span>
      </div>
    </>,
    document.body,
  );
}
