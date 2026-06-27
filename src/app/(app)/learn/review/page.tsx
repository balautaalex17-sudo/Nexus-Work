import { Section } from "@/components/ui/Section";
import { ReviewRunner } from "@/components/learn/ReviewRunner";

export const metadata = { title: "Review — Learn" };

export default function ReviewPage() {
  return (
    <Section maxWidth="md" className="!pt-6">
      <p className="eyebrow">Review</p>
      <h1 className="font-display text-[var(--text-2xl)] font-bold leading-tight text-[#2C2C24]">
        Bring your words back
      </h1>
      <ReviewRunner />
    </Section>
  );
}
