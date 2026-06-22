import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { StressDrill } from "@/components/speaking/StressDrill";

export default async function SpeakingStressPage() {
  const t = await getTranslations("practice.stress");
  return (
    <Section maxWidth="lg" spacing="default">
      <p className="eyebrow mb-3">{t("eyebrow")}</p>
      <h1 className="mb-3 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        {t("heading")}
      </h1>
      <p className="lede mb-8 max-w-2xl">{t("lede")}</p>
      <StressDrill />
    </Section>
  );
}
