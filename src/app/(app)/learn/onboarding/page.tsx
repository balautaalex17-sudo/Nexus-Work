import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { OnboardingFlow } from "@/components/learn/OnboardingFlow";

export async function generateMetadata() {
  const t = await getTranslations("learn.onboarding");
  return { title: t("metaTitle") };
}

export default function OnboardingPage() {
  return (
    <div className="relative">
      <BlobField
        animate
        blobs={[
          { color: "#5D7052", size: 420, top: "-8%", left: "-10%", opacity: 0.1, shape: 0 },
          { color: "#C18C5D", size: 340, bottom: "0%", right: "-8%", opacity: 0.1, shape: 2 },
        ]}
      />
      <Section maxWidth="md">
        <OnboardingFlow />
      </Section>
    </div>
  );
}
