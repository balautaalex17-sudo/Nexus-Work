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
  searchParams: Promise<{ topic?: string; lang?: string }>;
}) {
  const { topic, lang } = await searchParams;
  const t = await getTranslations("learn.flashcards");
  const res = await getVocabularyAction(lang);
  const allWords = "error" in res ? [] : res.words;
  const words = topic ? allWords.filter((w) => w.topic === topic) : allWords;

  return (
    <Section maxWidth="md" className="!pt-6">
      <Link href="/learn?tab=vocab" className="begin-button !px-5 !py-2 !text-xs mb-6">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToVocabulary")}
      </Link>
      <p className="eyebrow">{t("eyebrow")}</p>
      <h1 className="font-display text-[var(--text-2xl)] font-bold leading-tight text-[#2C2C24]">{t("heading")}</h1>
      <div className="mt-6">
        {words.length === 0 ? (
          <div className="rounded-[1.5rem] border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-12 text-center">
            <p className="font-display text-xl font-bold text-[#2C2C24]">{t("emptyTitle")}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[#676256]">{t("emptyBody")}</p>
          </div>
        ) : (
          <FlashcardDeck words={words} />
        )}
      </div>
    </Section>
  );
}
