import { Section } from "@/components/ui/Section";
import { TheoryList } from "@/components/learn/TheoryList";
import { allEntries, availableTopics } from "@/lib/teaching/theory";

export const metadata = { title: "Theory — Learn" };

export default function TheoryPage() {
  return (
    <Section maxWidth="lg" className="!pt-6">
      <TheoryList entries={allEntries()} topics={availableTopics()} />
    </Section>
  );
}
