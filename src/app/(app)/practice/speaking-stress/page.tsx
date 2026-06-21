import { Section } from "@/components/ui/Section";
import { StressDrill } from "@/components/speaking/StressDrill";

export default function SpeakingStressPage() {
  return (
    <Section maxWidth="lg" spacing="default">
      <p className="eyebrow mb-3">Pronunciation drill</p>
      <h1 className="mb-3 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        Word stress.
      </h1>
      <p className="lede mb-8 max-w-2xl">
        Commonly mis-stressed exam words. Say each one stressing the right syllable, and get a
        pronunciation score. Tap &quot;Hear it&quot; to copy the model.
      </p>
      <StressDrill />
    </Section>
  );
}
