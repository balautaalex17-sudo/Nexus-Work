import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { PlacementRunner } from "@/components/placement/PlacementRunner";
import { StartTour } from "@/components/tours/StartTour";

export default async function PlacementPage() {
  const t = await getTranslations("dashboard.placement");
  return (
    <Section maxWidth="lg" spacing="default">
      <StartTour tours={["placement"]} />
      <p className="eyebrow mb-3">{t("eyebrow")}</p>
      <h1 className="mb-3 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        {t("title")}
      </h1>
      <p className="lede mb-8 max-w-2xl">{t("lede")}</p>
      <div data-tour="placement-body">
        <PlacementRunner />
      </div>
    </Section>
  );
}
