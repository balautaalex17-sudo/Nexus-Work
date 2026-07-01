import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { TheoryList } from "@/components/learn/TheoryList";
import { availableTopics, theoryListItems } from "@/lib/teaching/theory";

export async function generateMetadata() {
  const t = await getTranslations("learn");
  return { title: t("theory.metaTitle") };
}

export default function TheoryPage() {
  // Match the feed's chrome EXACTLY — same wrapper + BlobField background and the
  // same `xl` column width — so moving between Discover/Vocabulary (in-page tabs)
  // and Theory (its own route) doesn't shift the shared section-tab control. The
  // feed is `xl`; Theory must be too, or the centered column narrows and the
  // left-aligned tabs jump inward on desktop.
  return (
    <div className="relative overflow-x-clip">
      <BlobField
        animate
        blobs={[
          { color: "#5D7052", size: 360, top: "-8%", left: "-10%", opacity: 0.07, shape: 0 },
          { color: "#C18C5D", size: 300, bottom: "10%", right: "-8%", opacity: 0.07, shape: 2 },
        ]}
      />
      <Section maxWidth="xl" className="!pt-6">
        <TheoryList items={theoryListItems()} topics={availableTopics()} />
      </Section>
    </div>
  );
}
