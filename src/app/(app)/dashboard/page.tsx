import Link from "next/link";
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { getStudyFocus } from "@/actions/study";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { ReadinessRing } from "@/components/dashboard/ReadinessRing";

// The dashboard is a launchpad: a greeting, an animated readiness ring (reward,
// not analytics — the breakdown stays on Diagnostics), the single best next
// action, and navigation tiles into Practice / Diagnostics / Mistakes. The next
// action comes from getStudyFocus() — the ONE next-action authority shared with
// the daily triage, so they never disagree. Entrance motion (staggered reveal +
// living blobs + the ring draw) is decorative and disabled under reduced-motion.
// (A first-run onboarding tour will plug in here in its own phase.)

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
  return (
    <Card
      shapeIndex={shapeIndex}
      lift
      className="reveal group flex h-full flex-col p-6"
      style={{ "--reveal-delay": `${delay}s` } as CSSProperties}
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FFFCF4] text-[#5D7052] transition-transform duration-300 ease-organic group-hover:scale-110">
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
          </div>
          {focus.hasData ? (
            <div
              className="reveal shrink-0 self-center"
              style={{ "--reveal-delay": "0.2s" } as CSSProperties}
            >
              <ReadinessRing
                value={focus.readiness}
                band={focus.band}
                level={focus.cefrLevel}
                label={tr("examReadiness")}
              />
            </div>
          ) : null}
        </div>
      </Section>

      <Section maxWidth="2xl" spacing="sm">
        <Card
          shapeIndex={2}
          className="reveal relative overflow-hidden"
          style={{ "--reveal-delay": "0.3s" } as CSSProperties}
        >
          <BlobField
            animate
            blobs={[{ shape: 4, color: "#5D7052", size: 220, top: "-80px", right: "-80px", opacity: 0.1 }]}
          />
          <p className="eyebrow mb-2">{t("doThisNext")}</p>
          <h2 className="font-display text-3xl text-[#2C2C24]">{action.title}</h2>
          <p className="mt-3 max-w-2xl text-[#78786C]">{action.blurb}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={action.href}>
              <Button>{action.cta}</Button>
            </Link>
            <Link href="/dashboard/today">
              <Button variant="outline">{t("todaysFocus")}</Button>
            </Link>
          </div>
        </Card>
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
