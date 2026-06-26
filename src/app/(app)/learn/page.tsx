import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { ExploreFeed } from "@/components/learn/ExploreFeed";

export const metadata = { title: "Learn — Nexus Work" };

export default function LearnHome() {
  return (
    <div className="relative">
      <BlobField
        animate
        blobs={[
          { color: "#5D7052", size: 360, top: "-8%", left: "-10%", opacity: 0.07, shape: 0 },
          { color: "#C18C5D", size: 300, bottom: "10%", right: "-8%", opacity: 0.07, shape: 2 },
        ]}
      />
      <Section maxWidth="lg" className="!pt-6">
        <ExploreFeed />
      </Section>
    </div>
  );
}
