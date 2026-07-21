import { getTranslations } from "next-intl/server";
import { ArticleGenerationSkeleton } from "@/components/learn/ArticleGenerationSkeleton";
import { Section } from "@/components/ui/Section";

export default async function Loading() {
  const t = await getTranslations("learn.reader");

  return (
    <Section maxWidth="xl" className="!pt-4 pb-12">
      <ArticleGenerationSkeleton
        backLabel={t("backToFeedLink")}
        statusLabel={t("preparingCaption")}
        statusDetail={t("stageSource")}
        statusBody={t("generationBody")}
      />
    </Section>
  );
}
