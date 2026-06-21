import { Section } from "@/components/ui/Section";
import { ShadowingLoop } from "@/components/speaking/ShadowingLoop";

export default function SpeakingShadowPage() {
  return (
    <Section maxWidth="lg" spacing="default">
      <p className="eyebrow mb-3">Shadowing</p>
      <h1 className="mb-3 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        Shadow a model answer.
      </h1>
      <p className="lede mb-8 max-w-2xl">
        Hear a natural model answer, then record yourself saying it. Compare your pronunciation,
        fluency and accuracy against the model and try again until it clicks.
      </p>
      <ShadowingLoop />
    </Section>
  );
}
