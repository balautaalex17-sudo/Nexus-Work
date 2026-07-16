"use client";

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
  loading = false,
  compact = false,
}: {
  word: string;
  entry?: WordEntry | null;
  quickGloss?: string;
  sentence?: string;
  statusLabel: string;
  loading?: boolean;
  compact?: boolean;
}) {
  const t = useTranslations("learn.wordDetails");
  const grammar = entry?.grammar ?? EMPTY_GRAMMATICAL_METADATA;
  const missing = loading ? t("loading") : t("notAvailable");
  const meaning = entry?.gloss || quickGloss || missing;

  return (
    <span aria-busy={loading} className={cn("block min-w-0", compact ? "text-sm" : "text-base")}>
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block break-words font-display text-xl font-bold leading-tight text-[#2C2C24]">{word}</span>
          <span className="mt-0.5 block text-xs font-semibold text-[#6E6A5B]">{t("meaning")}</span>
          <span className="mt-0.5 block break-words font-semibold text-[#5D7052]">{meaning}</span>
        </span>
        <span className="max-w-[9rem] flex-none rounded-full bg-[#5D7052]/10 px-2.5 py-1 text-right text-[11px] font-bold leading-tight text-[#486040]">
          {statusLabel}
        </span>
      </span>

      <span role="list" className={cn("grid grid-cols-2", compact ? "mt-3 gap-x-3 gap-y-2" : "mt-5 gap-x-5 gap-y-3")}>
        {grammaticalDetailFields(grammar).map((field) => (
          <span role="listitem" key={field.key} className="min-w-0">
            <span className="block text-xs font-semibold text-[#6E6A5B]">{fieldLabel(field.key, t)}</span>
            <span className="mt-0.5 block break-words font-semibold text-[#45403A]">
              {field.key === "partOfSpeech" && grammar.partOfSpeech
                ? partLabel(grammar.partOfSpeech, t)
                : field.value || missing}
            </span>
          </span>
        ))}
      </span>

      <span className={cn("block border-t border-[#DED8CF]", compact ? "mt-3 pt-3" : "mt-5 pt-4")}>
        <span className="block text-xs font-semibold text-[#6E6A5B]">{t("context")}</span>
        <span className="mt-1 block break-words italic leading-relaxed text-[#45403A]">
          {sentence?.trim() ? `“${sentence.trim()}”` : t("notAvailable")}
        </span>
      </span>
    </span>
  );
}
