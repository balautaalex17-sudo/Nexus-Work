import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { TheoryList } from "@/components/learn/TheoryList";
import { allEntries, availableTopics } from "@/lib/teaching/theory";

export async function generateMetadata() {
  const t = await getTranslations("learn");
  return { title: t("theory.metaTitle") };
}

export default function TheoryPage() {
  return (
    <Section maxWidth="lg" className="!pt-6">
      <TheoryList entries={allEntries()} topics={availableTopics()} />
    </Section>
  );
}
