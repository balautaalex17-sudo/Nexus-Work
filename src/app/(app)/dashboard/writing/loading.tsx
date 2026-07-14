import { getTranslations } from "next-intl/server";
import { BlobField } from "@/components/ui/BlobField";
import { Card } from "@/components/ui/Card";
import { LoadingIndicator } from "@/components/ui/LoadingIndicator";
import { Section } from "@/components/ui/Section";

export default async function WritingLoading() {
  const t = await getTranslations("errors");
  return (
    <Section maxWidth="2xl" spacing="sm" className="overflow-hidden">
      <BlobField
        blobs={[
          { shape: 0, color: "#5D7052", size: 360, top: "-120px", left: "-100px", opacity: 0.18 },
          { shape: 3, color: "#E6DCCD", size: 280, bottom: "-100px", right: "0", opacity: 0.5 },
        ]}
      />
      <Card shapeIndex={1} className="mx-auto max-w-3xl py-16 text-center !shadow-none">
        <p className="eyebrow mb-3">{t("loading.writingFeedback.eyebrow")}</p>
        <h1 className="mb-3 font-display text-3xl font-bold text-[#2C2C24] md:text-4xl">
          {t("loading.writingFeedback.title")}
        </h1>
        <p className="mb-6 text-[#676256]">{t("loading.writingFeedback.description")}</p>
        <LoadingIndicator expectedMs={15000} />
      </Card>
    </Section>
  );
}
