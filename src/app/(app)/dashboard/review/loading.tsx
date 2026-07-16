import { getTranslations } from "next-intl/server";
import { ReviewPreparation } from "@/components/practice/ReviewPreparation";
import { Section } from "@/components/ui/Section";

export default async function ReviewLoading() {
  const t = await getTranslations("mistakes.review");

  return (
    <Section maxWidth="2xl" spacing="sm">
      <p className="eyebrow mb-3">{t("eyebrow")}</p>
      <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        {t("title")}
      </h1>
      <p className="lede mb-8 max-w-2xl">{t("dueBody")}</p>
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <ReviewPreparation />
      </div>
    </Section>
  );
}
