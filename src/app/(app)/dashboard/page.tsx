import Link from "next/link";
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { NotePencil, ChartBar, Target } from "@phosphor-icons/react/dist/ssr";
import { getStudyFocus } from "@/actions/study";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { cn } from "@/lib/utils";
import { ReadinessRing } from "@/components/dashboard/ReadinessRing";
import { ExamCountdown } from "@/components/dashboard/ExamCountdown";
import { ConsistencyStrip } from "@/components/dashboard/ConsistencyStrip";
import { DoThisNextCard } from "@/components/dashboard/DoThisNextCard";
import { LooseEndCard } from "@/components/dashboard/LooseEndCard";

// The dashboard is a calm warm-paper LAUNCHPAD (not an analytics screen — the
// breakdown tables stay on Diagnostics). It answers the three questions a
// returning student asks on open, on three timescales: "is there time?" (the
// exam countdown under the ring), "am I showing up?" (the This-week strip), and
// "what did I just miss?" (the One-loose-end card). Everything is wired to REAL
// data with honest fallbacks — no streaks/XP, no fabricated numbers.
//
// DESIGN NOTE (do not "fix"): this preserves the app's established brand —
// Fraunces display, the cream/moss/clay/navy palette, organic Card radii, and
// CSS/IntersectionObserver motion. /design-taste-frontend name-bans those as
// fresh-build defaults, but here they are the existing brand, applied as a
// redesign-PRESERVE; only the skill's transferable anti-slop rules are adopted
// (honest numbers, interactive/empty states, real Phosphor icons, copy audit).

// Phosphor glyphs (real icons, not hand-rolled SVG) for the three nav tiles.
const TILE_ICON = {
  practice: NotePencil,
  diagnostics: ChartBar,
  mistakes: Target,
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
  delay,
}: {
  icon: keyof typeof TILE_ICON;
  shapeIndex: number;
  eyebrow: string;
  title: string;
  blurb: string;
  href: string;
  cta: string;
  variant?: "primary" | "outline";
  delay: number;
}) {
  const Icon = TILE_ICON[icon];
  return (
    <Card
      shapeIndex={shapeIndex}
      lift
      className="reveal group flex h-full flex-col p-6"
      style={{ "--reveal-delay": `${delay}s` } as CSSProperties}
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FFFCF4] text-[#5D7052] transition-transform duration-300 ease-organic group-hover:scale-110">
        <Icon size={22} weight="regular" />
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
  const focus = await getStudyFocus();
  const action = focus.top;
  const t = await getTranslations("dashboard.home");
  const tr = await getTranslations("dashboard.readiness");

  return (
    <>
      <Section maxWidth="2xl" spacing="sm" className="overflow-hidden">
        <BlobField
          animate
          blobs={[
            { shape: 0, color: "#183F73", size: 360, top: "-120px", right: "6%", opacity: 0.12 },
            { shape: 3, color: "#C18C5D", size: 280, bottom: "-110px", left: "-80px", opacity: 0.2 },
          ]}
        />
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="reveal" style={{ "--reveal-delay": "0.05s" } as CSSProperties}>
            <p className="eyebrow mb-3">{t("eyebrow")}</p>
            <h1 className="mb-3 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
              {t("title")}
            </h1>
            <p className="lede max-w-xl">{t("lede")}</p>
            {focus.attemptsToday > 0 ? (
              <p className="eyebrow mt-4 text-[#5D7052]">{t("papersToday", { count: focus.attemptsToday })}</p>
            ) : null}
          </div>
          {focus.hasData ? (
            <div
              className="reveal flex shrink-0 flex-col items-center self-center"
              style={{ "--reveal-delay": "0.2s" } as CSSProperties}
            >
              <ReadinessRing
                value={focus.readiness}
                band={focus.band}
                level={focus.cefrLevel}
                label={tr("examReadiness")}
              />
              <ExamCountdown
                hasExamDate={focus.hasExamDate}
                daysUntilExam={focus.daysUntilExam}
                examName={focus.examName}
                pacing={focus.pacing}
              />
            </div>
          ) : null}
        </div>
      </Section>

      {focus.hasData ? (
        <Section maxWidth="2xl" spacing="sm">
          <div className="reveal" style={{ "--reveal-delay": "0.28s" } as CSSProperties}>
            <ConsistencyStrip week={focus.weekActivity} />
          </div>
        </Section>
      ) : null}

      <Section maxWidth="2xl" spacing="sm">
        <div className={cn("grid gap-5", focus.looseEnd && "md:grid-cols-2")}>
          <DoThisNextCard
            action={action}
            weakest={focus.weakest}
            dueReviewCount={focus.dueReviewCount}
            minutes={focus.weakestMinutes}
            revealDelay={0.3}
          />
          {focus.looseEnd ? <LooseEndCard looseEnd={focus.looseEnd} revealDelay={0.38} /> : null}
        </div>
      </Section>

      <Section maxWidth="2xl" spacing="default">
        <div className="grid gap-5 md:grid-cols-3">
          <ActionTile
            icon="practice"
            shapeIndex={1}
            eyebrow={t("tilePracticeEyebrow")}
            title={t("tilePracticeTitle")}
            blurb={t("tilePracticeBlurb")}
            href="/practice"
            cta={t("tilePracticeCta")}
            variant="primary"
            delay={0.4}
          />
          <ActionTile
            icon="diagnostics"
            shapeIndex={4}
            eyebrow={t("tileProgressEyebrow")}
            title={t("tileProgressTitle")}
            blurb={t("tileProgressBlurb")}
            href="/dashboard/diagnostics"
            cta={t("tileProgressCta")}
            delay={0.48}
          />
          <ActionTile
            icon="mistakes"
            shapeIndex={5}
            eyebrow={t("tileMistakesEyebrow")}
            title={t("tileMistakesTitle")}
            blurb={t("tileMistakesBlurb")}
            href="/dashboard/mistakes?mode=drill"
            cta={t("tileMistakesCta")}
            delay={0.56}
          />
        </div>
      </Section>
    </>
  );
}
