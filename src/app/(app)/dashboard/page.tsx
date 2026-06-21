import Link from "next/link";
import { getDashboardSummary } from "@/actions/history";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";

// The dashboard is a pure launchpad: a greeting, the single best next action,
// and navigation tiles into Practice / Diagnostics / Mistakes. It shows no
// metrics, tables, or activity feed — all measurement lives on Diagnostics. It
// reads the summary only to CHOOSE the next action, never to display a number.
// (A first-run onboarding tour will plug in here in its own phase.)

function nextAction(summary: Awaited<ReturnType<typeof getDashboardSummary>>) {
  if (summary.unresolvedMistakes > 0) {
    return {
      title: "Clear your active mistakes",
      blurb:
        "Turn the questions you got wrong into automatic wins before starting another full paper.",
      href: "/dashboard/mistakes?mode=drill",
      cta: "Start a focused drill",
    };
  }
  if (summary.totalAttempts === 0) {
    return {
      title: "Build your baseline",
      blurb: "Take one paper, or the two-minute placement test, so the app can map your level.",
      href: "/practice",
      cta: "Start your first paper",
    };
  }
  return {
    title: "Keep your momentum",
    blurb: "You are in a clean state. Take a fresh paper to keep your streak and confidence up.",
    href: "/practice",
    cta: "Start a new paper",
  };
}

const TILE_ICON = {
  practice: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),
  diagnostics: (
    <>
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </>
  ),
  mistakes: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
} as const;

function ActionTile({
  icon,
  shapeIndex,
  eyebrow,
  title,
  blurb,
  href,
  cta,
  variant = "outline",
}: {
  icon: keyof typeof TILE_ICON;
  shapeIndex: number;
  eyebrow: string;
  title: string;
  blurb: string;
  href: string;
  cta: string;
  variant?: "primary" | "outline";
}) {
  return (
    <Card shapeIndex={shapeIndex} className="flex h-full flex-col p-6">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FFFCF4] text-[#5D7052]">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {TILE_ICON[icon]}
        </svg>
      </div>
      <p className="eyebrow mb-1">{eyebrow}</p>
      <h3 className="font-display text-2xl text-[#2C2C24]">{title}</h3>
      <p className="mt-2 flex-1 text-sm text-[#78786C]">{blurb}</p>
      <div className="mt-5">
        <Link href={href}>
          <Button variant={variant} size="sm">
            {cta}
          </Button>
        </Link>
      </div>
    </Card>
  );
}

export default async function DashboardPage() {
  const summary = await getDashboardSummary();
  const action = nextAction(summary);
  const isNewUser = summary.totalAttempts === 0;

  return (
    <>
      <Section maxWidth="2xl" spacing="sm" className="overflow-hidden">
        <BlobField
          blobs={[
            { shape: 0, color: "#183F73", size: 360, top: "-120px", right: "6%", opacity: 0.12 },
            { shape: 3, color: "#C18C5D", size: 280, bottom: "-110px", left: "-80px", opacity: 0.2 },
          ]}
        />
        <p className="eyebrow mb-3">Your workspace</p>
        <h1 className="mb-3 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
          Welcome back. Let&apos;s practise.
        </h1>
        <p className="lede max-w-xl">
          Jump straight into a paper, or pick up where you left off. Everything you have done so far
          is tracked over in Diagnostics.
        </p>
      </Section>

      <Section maxWidth="2xl" spacing="sm">
        <Card shapeIndex={2} className="relative overflow-hidden">
          <BlobField
            blobs={[{ shape: 4, color: "#5D7052", size: 220, top: "-80px", right: "-80px", opacity: 0.1 }]}
          />
          <p className="eyebrow mb-2">Do this next</p>
          <h2 className="font-display text-3xl text-[#2C2C24]">{action.title}</h2>
          <p className="mt-3 max-w-2xl text-[#78786C]">{action.blurb}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={action.href}>
              <Button>{action.cta}</Button>
            </Link>
            {isNewUser ? (
              <Link href="/placement">
                <Button variant="outline">Take placement test</Button>
              </Link>
            ) : null}
          </div>
        </Card>
      </Section>

      <Section maxWidth="2xl" spacing="default">
        <div className="grid gap-5 md:grid-cols-3">
          <ActionTile
            icon="practice"
            shapeIndex={1}
            eyebrow="Practice"
            title="Start a paper"
            blurb="Generate a fresh, exam-authentic paper in any part and level."
            href="/practice"
            cta="Choose a paper"
            variant="primary"
          />
          <ActionTile
            icon="diagnostics"
            shapeIndex={4}
            eyebrow="Diagnostics"
            title="See where you stand"
            blurb="Skill breakdown, exam readiness, a CEFR score report, and your progress over time."
            href="/dashboard/diagnostics"
            cta="Open diagnostics"
          />
          <ActionTile
            icon="mistakes"
            shapeIndex={5}
            eyebrow="Mistakes"
            title="Fix your weak spots"
            blurb="Review and drill the questions you got wrong — collected here automatically."
            href="/dashboard/mistakes?mode=drill"
            cta="Drill mistakes"
          />
        </div>
      </Section>
    </>
  );
}
