import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon";
import Link from "next/link";
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { LiveMarkDemo } from "@/components/landing/LiveMarkDemo";
import { DeferredLandingTail } from "@/components/landing/DeferredLandingTail";
import { ExamConstellation } from "@/components/landing/ExamConstellation";
import { HeroOrbs } from "@/components/landing/HeroOrbs";
import { JourneyShowcase } from "@/components/landing/JourneyShowcase";
import { LandingNav } from "@/components/landing/LandingNav";
import { ScopeChips } from "@/components/landing/ScopeChips";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { ScrollTop } from "@/components/landing/ScrollTop";
import { Reveal } from "@/components/landing/Reveal";

// The public landing page (logged-out). An animated, proof-led explainer in the
// warm-paper "Watch it teach you" style: a self-marking Live Mark demo (with
// per-exam tabs) proves the product, then the page explains its breadth (real
// exams, skills, levels, languages), its loop (pick -> sit -> review), and its
// depth (the journey loop, the speaking examiner). All motion is decorative,
// transform/opacity only, and degrades under prefers-reduced-motion. No
// fabricated metrics. Logged-in users are redirected to /dashboard below.

function ArrowIcon() {
  return <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} aria-hidden />;
}

export default async function LandingPage() {
  const t = await getTranslations("landing");

  return (
    <main id="main-content" tabIndex={-1} className="app-page relative">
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
      <LandingNav
        homeLabel={t("nav.home")}
        loginLabel={t("nav.logIn")}
        signupLabel={t("nav.signUp")}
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
          <div className="hero-left-fit min-w-0">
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
              <Link href="/signup" prefetch={false} className="max-sm:w-full">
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
              <Link
                href="/login"
                prefetch={false}
                className="font-semibold text-[#5D7052] hover:text-[#486040]"
              >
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
              <Link
                href="/login"
                prefetch={false}
                className="font-semibold text-[#5D7052] hover:text-[#486040]"
              >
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

      <DeferredLandingTail />
    </main>
  );
}
