import Link from "next/link";
import { getReviewQueue } from "@/actions/study";
import { SimilarMistakePracticeSession } from "@/components/SimilarMistakePracticeSession";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

// Today's review queue: oldest unresolved mistakes first, capped. Drilling an
// item marks it reviewed-for-today (similarPractice.lastPracticedAt), so it
// drops out of the queue and the list drains. Distinct from /dashboard/mistakes,
// which is the full browse/manage hub.
export default async function ReviewPage() {
  const queue = await getReviewQueue();

  if (queue.length === 0) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={3} className="py-12 text-center">
          <p className="eyebrow mb-3">Today&apos;s review</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">You&apos;re all caught up.</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#78786C]">
            Nothing is due for review right now. New mistakes are collected automatically as you
            practise — come back tomorrow, or take a fresh paper.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/practice">
              <Button>Start a paper</Button>
            </Link>
            <Link href="/dashboard/mistakes">
              <Button variant="outline">Browse all mistakes</Button>
            </Link>
          </div>
        </Card>
      </Section>
    );
  }

  return (
    <Section maxWidth="2xl" spacing="default">
      <p className="eyebrow mb-3">Today&apos;s review</p>
      <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        {queue.length} to review.
      </h1>
      <p className="lede mb-8 max-w-2xl">
        Your oldest unresolved mistakes, freshly re-asked. Get them right here and they clear from
        today&apos;s queue.
      </p>
      <SimilarMistakePracticeSession
        mistakes={queue}
        title="Today's review"
        description={`${queue.length} mistake${queue.length === 1 ? "" : "s"} to clear`}
      />
    </Section>
  );
}
