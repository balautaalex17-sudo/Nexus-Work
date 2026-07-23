import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { NavPill } from "@/components/ui/NavPill";
import { LiveMarkDemo } from "@/components/landing/LiveMarkDemo";
import { HeroOrbs } from "@/components/landing/HeroOrbs";
import { ScopeChips } from "@/components/landing/ScopeChips";
import { FreshMarquee } from "@/components/landing/FreshMarquee";
import { StickyCta } from "@/components/landing/StickyCta";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { ScrollTop } from "@/components/landing/ScrollTop";
import { Reveal } from "@/components/landing/Reveal";
import { CountUp } from "@/components/landing/CountUp";
import { WelcomeLanguage } from "@/components/landing/WelcomeLanguage";
import { LOCALE_COOKIE, NATIVE_LANGUAGE_COOKIE } from "@/i18n/config";

// Below-fold landing sections: chunk-split via next/dynamic (still
// server-rendered — no `ssr: false`) so their JS doesn't sit in the landing's
// first-load bundle and inflate hydration TBT. Above-fold/tiny pieces stay
// static imports.
const LearnShowcase = dynamic(() =>
  import("@/components/landing/learn-demo/LearnShowcase").then((m) => m.LearnShowcase)
);
const JourneyShowcase = dynamic(() =>
  import("@/components/landing/JourneyShowcase").then((m) => m.JourneyShowcase)
);
const SpeakingShowcase = dynamic(() =>
  import("@/components/landing/SpeakingShowcase").then((m) => m.SpeakingShowcase)
);
const FaqAccordion = dynamic(() =>
  import("@/components/landing/FaqAccordion").then((m) => m.FaqAccordion)
);
const ExamConstellation = dynamic(() =>
  import("@/components/landing/ExamConstellation").then((m) => m.ExamConstellation)
);
import { createClient } from "@/lib/supabase/server";
import { loadDemoArticles } from "@/lib/landing/demoBank";

// The public landing page (logged-out). An animated, proof-led explainer in the
// warm-paper "Watch it teach you" style: a self-marking Live Mark demo (with
// per-exam tabs) proves the product, then the page explains its breadth (real
// exams, skills, levels, languages), its loop (pick -> sit -> review), and its
// depth (the journey loop, the speaking examiner). All motion is decorative,
// transform/opacity only, and degrades under prefers-reduced-motion. No
// fabricated metrics. Logged-in users are redirected to /dashboard below.

// value + color are static facts; label/sub are localized (via the `key`).
const STATS: { value: number | string; suffix?: string; key: string; color: string }[] = [
  { value: 10, key: "exams", color: "#5D7052" },
  { value: 4, key: "languages", color: "#8F5E35" },
  { value: 4, key: "skills", color: "#183F73" },
  { value: "A1–C2", key: "levels", color: "#5D7052" },
];

function ArrowIcon() {
  return <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} aria-hidden />;
}

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  const cookieStore = await cookies();
  const shouldWelcomeLanguage =
    !cookieStore.has(LOCALE_COOKIE) && !cookieStore.has(NATIVE_LANGUAGE_COOKIE);
  const t = await getTranslations("landing");
  // Real stories for the Learn demo, straight from the shared article bank
  // (pure cache read; null → the demo falls back to its preset stories).
  const demoArticles = await loadDemoArticles();

  return (
    <>
      {shouldWelcomeLanguage ? <WelcomeLanguage /> : null}
      <main
        aria-hidden={shouldWelcomeLanguage || undefined}
        inert={shouldWelcomeLanguage || undefined}
        className="app-page relative"
      >
      {/* Continuous hero ambience. The warm wash AND the drifting blobs span
          from the very top of the page, through the nav, into the hero — one
          clipped container starting at y=0 — so the decorative tint has no seam
          at the hero section's edge. (The blobs used to live inside the hero
          Section, whose overflow-hidden clipped them so the tint began abruptly
          right under the nav, leaving a visible horizontal line.) */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(120%_75%_at_50%_-12%,rgba(193,140,93,0.16)_0%,rgba(93,112,82,0.07)_42%,transparent_72%)]" />
        <BlobField
          animate
          blobs={[
            { shape: 0, color: "#5D7052", size: 520, top: "-120px", left: "-150px", opacity: 0.16 },
            { shape: 2, color: "#8F5E35", size: 420, top: "150px", right: "-150px", opacity: 0.13 },
            { shape: 3, color: "#183F73", size: 340, top: "300px", left: "26%", opacity: 0.08 },
          ]}
        />
      </div>
      <ScrollTop />
      <ScrollProgress />
      <NavPill
        links={[{ href: "/", label: t("nav.home") }]}
        rightSlot={
          <>
            <Link
              href="/login"
              className="border-b-0 whitespace-nowrap px-1 max-lg:py-3 text-[11px] min-[360px]:text-xs sm:px-3 sm:text-sm font-bold text-[#2C2C24]/80 hover:text-[#5D7052]"
            >
              {t("nav.logIn")}
            </Link>
            <Link href="/signup">
              <Button size="sm" className="max-sm:!px-3 max-sm:!text-[11px] min-[360px]:max-sm:!text-xs">
                {t("nav.signUp")}
              </Button>
            </Link>
          </>
        }
      />

      {/* ───────────────── Hero ───────────────── */}
      {/* Tight top padding (override the `lg` preset's 80px) so the hero content
          sits just under the flush nav with no dead band above it; keep the
          generous bottom padding. `!` because cn() is a plain join, not merge. */}
      <Section maxWidth="2xl" spacing="lg" className="overflow-hidden landing-hero-fit">
        <div className="relative grid grid-cols-[minmax(0,1fr)] items-center gap-12 max-lg:gap-8 lg:items-start lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.25fr)] lg:gap-24">
          {/* Decorative exam "bubbles" scattered across the empty middle between
              the text column and the (right-aligned) demo card. Two tiers: a
              couple always in the safe gap, plus a few filling the wider space
              toward the card that only opens up >= 1366px (measured), so they
              never overlap content. Hidden below lg (the hero stacks there). */}
          <HeroOrbs />
          {/* Left — the promise, explained.
              At `lg` (the two-column hero) the vertical rhythm is tightened so
              the whole column — eyebrow through the login link — fits in one
              viewport beside the full demo card, at FULL readable type size (no
              zoom). Base/tablet spacing is untouched: below lg the hero stacks
              and scrolls, so it stays comfortably loose. */}
          <div className="reveal-flat hero-left-fit min-w-0" style={{ "--reveal-delay": "0.05s" } as CSSProperties}>
            <h1 className="mb-6 max-lg:mb-4 font-display text-4xl font-bold leading-[1.06] tracking-tight text-[#2C2C24] md:text-5xl lg:mb-4 lg:text-6xl">
              {t.rich("hero.headline", {
                accent: (chunks) => <span className="text-[#5D7052]">{chunks}</span>,
              })}
            </h1>
            <p className="lede mb-5 max-lg:mb-4 max-w-md lg:mb-4">{t("hero.lede")}</p>
            <p className="mb-7 max-lg:mb-5 max-w-md text-sm text-[#676256] lg:mb-5">{t("hero.subcopy")}</p>
            <div className="mb-8 max-lg:mb-6 lg:mb-6">
              <ScopeChips />
            </div>
            <div className="flex flex-wrap items-center gap-4 max-sm:gap-3">
              <Link href="/signup" className="max-sm:w-full">
                <Button size="lg" className="max-sm:w-full">
                  {t("hero.startPractising")}
                  <ArrowIcon />
                </Button>
              </Link>
              {/* "See how it works" — native smooth-scroll to the flow section. */}
              <a
                href="#how-it-works"
                className="group inline-flex items-center gap-2.5 text-sm font-bold text-[#5C5C50] transition-colors hover:text-[#5D7052]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FFFDF8] text-[#5D7052] transition-all duration-300 group-hover:scale-105 group-hover:border-[#5D7052]/40 group-hover:shadow-[0_8px_20px_-8px_rgba(93,112,82,0.4)]">
                  <HugeiconsIcon icon={PlayIcon} size={15} strokeWidth={2.25} aria-hidden />
                </span>
                {t("hero.seeHowItWorks")}
              </a>
            </div>

            {/* Static breadth strip — reads well even with motion off: the four
                skills and three languages, separated from the CTAs by a hairline. */}
            <div className="hidden lg:block mt-9 border-t border-dashed border-[#E6DCCD] pt-7 lg:mt-6 lg:pt-5">
              <div className="flex flex-wrap items-center gap-x-8 gap-y-5 lg:gap-y-4">
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">
                    {t("hero.everySkill")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {["reading", "writing", "listening", "speaking"].map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-[#E6DCCD] bg-[#FEFEFA] px-3 py-1 text-[12px] font-semibold text-[#5C5C50]"
                      >
                        {t(`hero.skills.${skill}`)}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">
                    {t("hero.threeLanguages")}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-[15px] font-semibold text-[#5C5C50]">
                    <span>English</span>
                    <span className="text-[#D8D0C2]">·</span>
                    <span>Español</span>
                    <span className="text-[#D8D0C2]">·</span>
                    <span>Français</span>
                    <span className="text-[#D8D0C2]">·</span>
                    <span>Deutsch</span>
                  </div>
                </div>
              </div>
            </div>

            <p className="hidden lg:block mt-7 text-[13px] text-[#6E6A5B] lg:mt-5">
              {t("hero.alreadyPractising")}{" "}
              <Link href="/login" className="font-semibold text-[#5D7052] hover:text-[#486040]">
                {t("nav.logIn")}
              </Link>
            </p>
          </div>

          {/* Right — the proof: the self-marking demo IS the hero animation
              (purpose = explanation). No fabricated readiness metric. */}
          <div
            className="reveal hero-demo-fit flex min-w-0 justify-center lg:justify-end"
            style={{ "--reveal-delay": "0.2s" } as CSSProperties}
          >
            <LiveMarkDemo />
          </div>

          {/* Mobile-only reprise of the breadth strip + login line, so the demo
              card (the proof) leads on phones instead of trailing after a long
              scroll of static facts. Desktop renders the originals above
              (hidden here at lg via `lg:hidden`) — this block never appears
              there, so the two-column grid is untouched at lg. */}
          <div className="lg:hidden mt-2">
            <div className="border-t border-dashed border-[#E6DCCD] pt-7">
              <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">
                    {t("hero.everySkill")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {["reading", "writing", "listening", "speaking"].map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-[#E6DCCD] bg-[#FEFEFA] px-3 py-1 text-[12px] font-semibold text-[#5C5C50]"
                      >
                        {t(`hero.skills.${skill}`)}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">
                    {t("hero.threeLanguages")}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-[15px] font-semibold text-[#5C5C50]">
                    <span>English</span>
                    <span className="text-[#D8D0C2]">·</span>
                    <span>Español</span>
                    <span className="text-[#D8D0C2]">·</span>
                    <span>Français</span>
                    <span className="text-[#D8D0C2]">·</span>
                    <span>Deutsch</span>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-6 text-[13px] text-[#6E6A5B]">
              {t("hero.alreadyPractising")}{" "}
              <Link href="/login" className="font-semibold text-[#5D7052] hover:text-[#486040]">
                {t("nav.logIn")}
              </Link>
            </p>
          </div>
        </div>
      </Section>

      {/* ───────────────── Built for real exams ───────────────── */}
      <Section maxWidth="2xl" spacing="default">
        <Reveal className="mb-8 text-center md:mb-10">
          <p className="eyebrow">{t("exams.eyebrow")}</p>
        </Reveal>
        <ExamConstellation />
      </Section>

      {/* ───────────────── Your journey, one paper ───────────────── */}
      {/* id="how-it-works": this is what the hero's "See how it works" button
          scrolls to — the actual step-by-step exam-practice loop. Moved
          ahead of Speaking/Learn Showcase so the core loop is explained
          before the deeper features. */}
      <Section maxWidth="2xl" spacing="default" id="how-it-works" className="scroll-mt-24">
        <Reveal className="mb-7 md:mb-10">
          <p className="eyebrow mb-3 md:mb-4">{t("journey.eyebrow")}</p>
          <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("journey.heading")}
          </h2>
        </Reveal>
        <JourneyShowcase />
      </Section>

      {/* ───────────────── Speaking that speaks back ───────────────── */}
      <Section maxWidth="2xl" tone="stone" spacing="default">
        <Reveal className="mb-10 md:mb-14">
          <p className="eyebrow mb-3 md:mb-4">{t("speaking.eyebrow")}</p>
          <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("speaking.heading")}
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <SpeakingShowcase />
        </Reveal>
      </Section>

      {/* ───────────────── Learn showcase (interactive demo) ───────────────── */}
      {/* maxWidth 3xl (screen-2xl): the demo band runs wider than the rest of
          the page — the interactive app window is this section's whole point.
          No id/scroll-mt-24 here — "See how it works" now anchors to the
          Journey section above, which is the actual step-by-step exam loop.
          This section is the "there's more than pass/fail" reveal, placed
          right before the differentiator band. */}
      <Section maxWidth="3xl" spacing="sm">
        <LearnShowcase initialLive={demoArticles} />
      </Section>

      {/* ───────────────── Differentiator band ───────────────── */}
      <Section maxWidth="xl" tone="moss" spacing="lg">
        <Reveal className="text-center">
          <p className="mx-auto max-w-3xl font-display text-xl font-semibold leading-snug tracking-tight md:text-[1.75rem]">
            {t("differentiator.text")}
          </p>
        </Reveal>
      </Section>

      {/* ───────────────── Fresh every time (marquee) ───────────────── */}
      <Section maxWidth="3xl" spacing="sm">
        <Reveal className="mb-6 text-center">
          <p className="eyebrow">{t("marquee.eyebrow")}</p>
        </Reveal>
        <FreshMarquee />
      </Section>

      {/* ───────────────── Scope stats ───────────────── */}
      <Section maxWidth="xl" spacing="default">
        <Reveal>
          <div className="grid grid-cols-2 gap-6 rounded-[2rem] border border-[#E6DCCD] bg-[#FEFEFA] px-6 py-10 md:grid-cols-4 md:gap-8 md:px-12 md:py-12">
            {STATS.map((stat) => (
              <div key={stat.key} className="text-center">
                <p className="font-display text-3xl font-bold md:text-4xl" style={{ color: stat.color }}>
                  {typeof stat.value === "number" ? <CountUp value={stat.value} suffix={stat.suffix} /> : stat.value}
                </p>
                <p className="mt-2 text-sm font-bold text-[#2C2C24]">{t(`stats.${stat.key}.label`)}</p>
                <p className="text-xs text-[#6E6A5B]">{t(`stats.${stat.key}.sub`)}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      {/* ───────────────── FAQ ───────────────── */}
      <Section maxWidth="xl" spacing="default">
        <Reveal className="mb-10 text-center md:mb-14">
          <p className="eyebrow mb-3 md:mb-4">{t("faq.eyebrow")}</p>
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("faq.heading")}
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <FaqAccordion />
        </Reveal>
      </Section>

      {/* ───────────────── Close (conversion) ───────────────── */}
      <Section maxWidth="2xl" spacing="lg" className="overflow-hidden">
        <BlobField
          animate
          blobs={[
            { shape: 4, color: "#5D7052", size: 460, top: "-120px", right: "-120px", opacity: 0.16 },
            { shape: 1, color: "#8F5E35", size: 360, bottom: "-160px", left: "-100px", opacity: 0.16 },
          ]}
        />
        <Reveal className="text-center">
          <p className="eyebrow mb-3 md:mb-4">{t("cta.eyebrow")}</p>
          <h2 className="mx-auto mb-5 max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:mb-6 md:text-4xl">
            {t.rich("cta.heading", {
              br: () => <br />,
              accent: (chunks) => <span className="text-[#5D7052]">{chunks}</span>,
            })}
          </h2>
          <p className="lede mx-auto mb-8 max-w-xl md:mb-10">{t("cta.lede")}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg">
                {t("cta.startFirstPaper")}
                <ArrowIcon />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="ghost" size="lg">
                {t("cta.haveAccount")}
              </Button>
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.12} className="mt-14">
          <p className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-display text-[15px] font-semibold tracking-wide text-[#BBB4A6]">
            {["KET", "PET", "FCE", "CAE", "CPE", "IELTS", "TOEFL", "DELE", "DELF", "Goethe"].map((code) => (
              <span key={code}>{code}</span>
            ))}
          </p>
        </Reveal>
      </Section>

      <footer className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-dashed border-[#DED8CF] py-10 text-xs text-[#676256]">
          <span className="font-display text-base italic text-[#2C2C24]">Nexas Work</span>
          <span>{t("footer.tagline")}</span>
        </div>
      </footer>

        <StickyCta />
      </main>
    </>
  );
}
