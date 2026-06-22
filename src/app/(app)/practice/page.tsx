import Link from "next/link";
import { PracticeSelectorForm } from "@/components/PracticeSelectorForm";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

const SPEAKING_LAB = [
  {
    href: "/practice/speaking-interview",
    eyebrow: "Full test",
    title: "Speaking interview",
    blurb: "All four FCE speaking parts in order, with a combined score at the end.",
    cta: "Start interview",
  },
  {
    href: "/practice/speaking-shadow",
    eyebrow: "Shadowing",
    title: "Shadow a model",
    blurb: "Hear a natural model answer, record yourself, and compare your pronunciation.",
    cta: "Start shadowing",
  },
  {
    href: "/practice/speaking-stress",
    eyebrow: "Pronunciation",
    title: "Word stress",
    blurb: "Drill commonly mis-stressed exam words and get a per-word score.",
    cta: "Start drill",
  },
];

const EXAM_REALISM = [
  {
    href: "/mock",
    eyebrow: "Timed mock",
    title: "Sit a timed mock",
    blurb: "A whole paper under official time pressure, single submit, ending in a score report. Refresh-safe.",
    cta: "Choose a mock",
  },
  {
    href: "/practice/builder",
    eyebrow: "Custom test",
    title: "Build your own test",
    blurb: "Pick a level and the parts you want, save it, and run it as one timed sitting.",
    cta: "Open the builder",
  },
];

const YOUR_CONTENT = [
  {
    href: "/practice/from-text",
    eyebrow: "Paste text",
    title: "Practise on your own text",
    blurb: "Paste any passage and get reading questions or an open cloze generated from it.",
    cta: "Paste a text",
  },
  {
    href: "/practice/word-list",
    eyebrow: "Word list",
    title: "Drill your own words",
    blurb: "Enter the words you keep forgetting and practise them in context, scored and saved.",
    cta: "Enter words",
  },
];

export default function PracticeSelectorPage() {
  return (
    <>
      <PracticeSelectorForm />
      <Section maxWidth="2xl" spacing="default">
        <div className="mb-6">
          <p className="eyebrow mb-2">Exam realism</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            Practise under real conditions.
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {EXAM_REALISM.map((item, i) => (
            <Card key={item.href} shapeIndex={i + 1} className="flex h-full flex-col p-6">
              <p className="eyebrow mb-1">{item.eyebrow}</p>
              <h3 className="font-display text-2xl text-[#2C2C24]">{item.title}</h3>
              <p className="mt-2 flex-1 text-sm text-[#78786C]">{item.blurb}</p>
              <div className="mt-5">
                <Link href={item.href}>
                  <Button variant="outline" size="sm">
                    {item.cta}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </Section>
      <Section maxWidth="2xl" spacing="default">
        <div className="mb-6">
          <p className="eyebrow mb-2">Your content</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            Bring your own material.
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {YOUR_CONTENT.map((item, i) => (
            <Card key={item.href} shapeIndex={i + 1} className="flex h-full flex-col p-6">
              <p className="eyebrow mb-1">{item.eyebrow}</p>
              <h3 className="font-display text-2xl text-[#2C2C24]">{item.title}</h3>
              <p className="mt-2 flex-1 text-sm text-[#78786C]">{item.blurb}</p>
              <div className="mt-5">
                <Link href={item.href}>
                  <Button variant="outline" size="sm">
                    {item.cta}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </Section>
      <Section maxWidth="2xl" tone="stone" spacing="default">
        <div className="mb-6">
          <p className="eyebrow mb-2">Speaking lab</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            Go deeper on speaking.
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {SPEAKING_LAB.map((item, i) => (
            <Card key={item.href} shapeIndex={i + 1} className="flex h-full flex-col p-6">
              <p className="eyebrow mb-1">{item.eyebrow}</p>
              <h3 className="font-display text-2xl text-[#2C2C24]">{item.title}</h3>
              <p className="mt-2 flex-1 text-sm text-[#78786C]">{item.blurb}</p>
              <div className="mt-5">
                <Link href={item.href}>
                  <Button variant="outline" size="sm">
                    {item.cta}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}
