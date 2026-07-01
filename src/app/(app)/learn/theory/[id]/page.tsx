import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Section } from "@/components/ui/Section";
import { TheoryEntryView } from "@/components/learn/TheoryEntryView";
import { getEntry, relatedEntries } from "@/lib/teaching/theory";

export async function generateMetadata() {
  const t = await getTranslations("learn");
  return { title: t("theory.metaTitle") };
}

export default async function TheoryEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = getEntry(id);
  if (!entry) notFound();
  return (
    <Section maxWidth="lg" className="!pt-6">
      <TheoryEntryView entry={entry} related={relatedEntries(entry)} />
    </Section>
  );
}
