import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PracticeSelectorForm } from "@/components/PracticeSelectorForm";
import { StartTour } from "@/components/tours/StartTour";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { examSchema, type Exam } from "@/lib/exercises/types";

const SPEAKING_LAB = [
  { href: "/practice/speaking-interview", key: "speakingInterview" },
  { href: "/practice/speaking-shadow", key: "speakingShadow" },
  { href: "/practice/speaking-stress", key: "speakingStress" },
];

const EXAM_REALISM = [
  { href: "/mock", key: "timedMock" },
  { href: "/practice/builder", key: "customTest" },
];

const YOUR_CONTENT = [
  { href: "/practice/from-text", key: "pasteText" },
  { href: "/practice/word-list", key: "wordList" },
];

export default async function PracticeSelectorPage({
  searchParams,
}: {
  searchParams: Promise<{ exam?: string }>;
}) {
  const params = await searchParams;
  const parsedExam = examSchema.safeParse(params.exam);
  const initialExam: Exam | undefined = parsedExam.success ? parsedExam.data : undefined;
  const t = await getTranslations("practice");

  const card = (
    item: { href: string; key: string },
    i: number,
  ) => (
    <Card key={item.href} shapeIndex={i + 1} className="flex h-full flex-col p-6">
      <p className="eyebrow mb-1">{t(`cards.${item.key}.eyebrow`)}</p>
      <h3 className="font-display text-2xl text-[#2C2C24]">{t(`cards.${item.key}.title`)}</h3>
      <p className="mt-2 flex-1 text-sm text-[#676256]">{t(`cards.${item.key}.blurb`)}</p>
      <div className="mt-5">
        <Link href={item.href}>
          <Button variant="outline" size="sm">
            {t(`cards.${item.key}.cta`)}
          </Button>
        </Link>
      </div>
    </Card>
  );

  return (
    <>
      <StartTour tours={["practice"]} />
      <PracticeSelectorForm initialExam={initialExam} />
      <Section maxWidth="2xl" spacing="default">
        <div className="mb-6">
          <p className="eyebrow mb-2">{t("sections.examRealismEyebrow")}</p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("sections.examRealismHeading")}
          </h2>
        </div>
        {/* Tour anchors sit on the card grids (not the full-width Sections) so
            the spotlight hugs the actual feature cards instead of a padded band. */}
        <div className="grid gap-5 md:grid-cols-2" data-tour="practice-realism">
          {EXAM_REALISM.map((item, i) => card(item, i))}
        </div>
      </Section>
      <Section maxWidth="2xl" spacing="default">
        <div className="mb-6">
          <p className="eyebrow mb-2">{t("sections.yourContentEyebrow")}</p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("sections.yourContentHeading")}
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2" data-tour="practice-content">
          {YOUR_CONTENT.map((item, i) => card(item, i))}
        </div>
      </Section>
      <Section maxWidth="2xl" tone="stone" spacing="default">
        <div className="mb-6">
          <p className="eyebrow mb-2">{t("sections.speakingLabEyebrow")}</p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("sections.speakingLabHeading")}
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3" data-tour="practice-speaking">
          {SPEAKING_LAB.map((item, i) => card(item, i))}
        </div>
      </Section>
    </>
  );
}
