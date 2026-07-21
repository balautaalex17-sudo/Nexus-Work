import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { Section } from "@/components/ui/Section";
import { FlashcardDeck } from "@/components/learn/FlashcardDeck";
import { getVocabularyAction } from "@/actions/teaching";

export async function generateMetadata() {
  const t = await getTranslations("learn.flashcards");
  return { title: t("pageTitle") };
}

export default async function FlashcardsPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; lang?: string; scope?: string }>;
}) {
  const { topic, lang, scope } = await searchParams;
  const t = await getTranslations("learn.flashcards");
  const res = await getVocabularyAction(lang);
  const allWords = "error" in res ? [] : res.words;
  const words = topic ? allWords.filter((w) => w.topic === topic) : allWords;

  return (
    <Section maxWidth="md" className="!pt-5 sm:!pt-7">
      <Link
        href="/learn?tab=vocab"
        className="mb-2 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] motion-reduce:transition-none"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToVocabulary")}
      </Link>
      <div className="grid max-w-3xl gap-2 sm:grid-cols-[minmax(0,1.1fr)_minmax(16rem,0.9fr)] sm:items-end sm:gap-8">
        <h1 className="font-display text-[var(--text-2xl)] font-bold leading-tight text-[#2C2C24]">{t("heading")}</h1>
        <p className="text-sm leading-relaxed text-[#676256]">{t("intro")}</p>
      </div>
      <div className="mt-4 sm:mt-5">
        {words.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-12 text-center">
            <p className="font-display text-xl font-bold text-[#2C2C24]">{t("emptyTitle")}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[#676256]">{t("emptyBody")}</p>
            <Link href="/learn" className="submit-btn mt-5 inline-flex">
              {t("findStory")}
            </Link>
          </div>
        ) : (
          <FlashcardDeck words={words} initialScope={scope === "due" ? "due" : "all"} />
        )}
      </div>
    </Section>
  );
}
