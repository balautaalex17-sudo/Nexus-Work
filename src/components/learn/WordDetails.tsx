"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import {
  EMPTY_GRAMMATICAL_METADATA,
  grammaticalDetailFields,
  type GrammaticalDetailKey,
  type PartOfSpeech,
  type WordEntry,
} from "@/lib/teaching/wordDetails";

function partLabel(part: PartOfSpeech, t: ReturnType<typeof useTranslations>): string {
  switch (part) {
    case "noun": return t("parts.noun");
    case "verb": return t("parts.verb");
    case "adjective": return t("parts.adjective");
    case "adverb": return t("parts.adverb");
    case "pronoun": return t("parts.pronoun");
    case "preposition": return t("parts.preposition");
    case "conjunction": return t("parts.conjunction");
    case "determiner": return t("parts.determiner");
    case "interjection": return t("parts.interjection");
    case "numeral": return t("parts.numeral");
    case "particle": return t("parts.particle");
  }
}

function fieldLabel(key: GrammaticalDetailKey, t: ReturnType<typeof useTranslations>): string {
  switch (key) {
    case "partOfSpeech": return t("partOfSpeech");
    case "lemma": return t("lemma");
    case "infinitive": return t("infinitive");
    case "tense": return t("tense");
    case "person": return t("person");
    case "article": return t("article");
    case "gender": return t("gender");
    case "plural": return t("plural");
  }
}

export function WordDetails({
  word,
  entry,
  quickGloss,
  sentence,
  statusLabel,
  translationLoading = false,
  translationFailed = false,
  loading = false,
  failed = false,
  onRequestDetails,
  onRetryTranslation,
  onRetry,
  compact = false,
}: {
  word: string;
  entry?: WordEntry | null;
  quickGloss?: string;
  sentence?: string;
  statusLabel: string;
  translationLoading?: boolean;
  translationFailed?: boolean;
  loading?: boolean;
  failed?: boolean;
  onRequestDetails?: () => void;
  onRetryTranslation?: () => void;
  onRetry?: () => void;
  compact?: boolean;
}) {
  const t = useTranslations("learn.wordDetails");
  const grammar = entry?.grammar ?? EMPTY_GRAMMATICAL_METADATA;
  const detailFields = entry
    ? grammaticalDetailFields(grammar).filter((field) => Boolean(field.value))
    : [];
  const meaning = entry?.gloss || quickGloss;

  return (
    <div
      aria-busy={translationLoading || loading}
      className={cn("min-w-0", compact ? "text-sm" : "text-base")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="block break-words font-display text-xl font-bold leading-tight text-[#2C2C24]">{word}</span>
          <span className="mt-1 block text-xs font-semibold text-[#6E6A5B]">{t("meaning")}</span>
          <div aria-live="polite">
            {meaning ? (
              <span
                data-testid="word-translation"
                data-word-translation
                className="mt-0.5 block break-words text-base font-semibold leading-snug text-[#5D7052]"
              >
                {meaning}
              </span>
            ) : translationLoading ? (
              <span role="status" className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-[#6E6A5B]">
                <span aria-hidden className="h-3 w-20 animate-pulse rounded-full bg-[#5D7052]/18 motion-reduce:animate-none" />
                {t("translationLoading")}
              </span>
            ) : translationFailed ? (
              <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs font-semibold text-[#6E6A5B]">
                <span role="status">{t("translationUnavailable")}</span>
                {onRetryTranslation && (
                  <button
                    type="button"
                    onClick={onRetryTranslation}
                    className="min-h-11 rounded-full px-2 font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] motion-reduce:transition-none"
                  >
                    {t("translationRetry")}
                  </button>
                )}
              </span>
            ) : (
              <span data-testid="word-translation" className="mt-0.5 block font-semibold text-[#6E6A5B]">
                {t("notAvailable")}
              </span>
            )}
          </div>
        </div>
        <span className="max-w-[9rem] flex-none rounded-full bg-[#5D7052]/10 px-2.5 py-1 text-right text-[11px] font-bold leading-tight text-[#486040]">
          {statusLabel}
        </span>
      </div>

      <details
        data-testid="word-details"
        onToggle={(event) => {
          if (event.currentTarget.open && !entry && !loading && !failed) {
            onRequestDetails?.();
          }
        }}
        className={cn("group border-t border-[#DED8CF]", compact ? "mt-3" : "mt-5")}
      >
        <summary
          data-testid="word-details-summary"
          className="flex min-h-11 touch-manipulation cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-2 text-sm font-bold text-[#45403A] outline-none transition-colors hover:text-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden motion-reduce:transition-none"
        >
          <span>{t("moreDetails")}</span>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={17}
            strokeWidth={2}
            aria-hidden
            className="flex-none transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
          />
        </summary>

        <div className="pb-1 pt-2">
          {loading || (!entry && !failed) ? (
            <div role="status" className="rounded-xl bg-[#F0EBE5]/65 p-3 text-xs font-semibold text-[#6E6A5B]">
              <span>{t("detailsLoading")}</span>
              <span aria-hidden className="mt-3 grid grid-cols-2 gap-2.5">
                <span className="h-8 animate-pulse rounded-lg bg-[#DED8CF]/75 motion-reduce:animate-none" />
                <span className="h-8 animate-pulse rounded-lg bg-[#DED8CF]/75 motion-reduce:animate-none" />
              </span>
            </div>
          ) : failed ? (
            <div className="rounded-xl bg-[#F0EBE5]/65 p-3">
              <p className="text-xs font-semibold text-[#6E6A5B]">{t("detailsUnavailable")}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-1.5 min-h-11 rounded-full px-3 text-xs font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] motion-reduce:transition-none"
                >
                  {t("retry")}
                </button>
              )}
            </div>
          ) : detailFields.length > 0 ? (
            <div role="list" className="grid grid-cols-2 gap-x-4 gap-y-3">
              {detailFields.map((field) => (
                <div role="listitem" key={field.key} className="min-w-0">
                  <span className="block text-xs font-semibold text-[#6E6A5B]">{fieldLabel(field.key, t)}</span>
                  <span className="mt-0.5 block break-words font-semibold text-[#45403A]">
                    {field.key === "partOfSpeech" && grammar.partOfSpeech
                      ? partLabel(grammar.partOfSpeech, t)
                      : field.value}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs font-semibold text-[#6E6A5B]">{t("grammarUnavailable")}</p>
          )}

          <div className="mt-3 border-t border-[#DED8CF] pt-3">
            <span className="block text-xs font-semibold text-[#6E6A5B]">{t("context")}</span>
            <span className="mt-1 block break-words italic leading-relaxed text-[#45403A]">
              {sentence?.trim() ? `“${sentence.trim()}”` : t("notAvailable")}
            </span>
          </div>
        </div>
      </details>
    </div>
  );
}
