import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { ReviewRunner } from "@/components/learn/ReviewRunner";

export async function generateMetadata() {
  const t = await getTranslations("learn.review");
  return { title: t("pageTitle") };
}

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const t = await getTranslations("learn.review");
  return (
    <Section maxWidth="md" className="!pt-6">
      <p className="eyebrow">{t("eyebrow")}</p>
      <h1 className="font-display text-[var(--text-2xl)] font-bold leading-tight text-[#2C2C24]">
        {t("pageHeading")}
      </h1>
      <ReviewRunner language={lang} />
    </Section>
  );
}
