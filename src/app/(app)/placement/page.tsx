import { Section } from "@/components/ui/Section";
import { PlacementRunner } from "@/components/placement/PlacementRunner";

export default function PlacementPage() {
  return (
    <Section maxWidth="lg" spacing="default">
      <p className="eyebrow mb-3">Placement test</p>
      <h1 className="mb-3 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        Find your starting level.
      </h1>
      <p className="lede mb-8 max-w-2xl">
        A short mix of grammar and vocabulary questions across levels. Answer all of them and we
        will estimate your CEFR level and save it to your profile. It takes about two minutes.
      </p>
      <PlacementRunner />
    </Section>
  );
}
