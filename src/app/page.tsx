import Link from "next/link";
import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { NavPill } from "@/components/ui/NavPill";
import { LiveMarkDemo } from "@/components/landing/LiveMarkDemo";
import { HeroOrbs } from "@/components/landing/HeroOrbs";
import { ScopeChips } from "@/components/landing/ScopeChips";
import { FeatureStrip } from "@/components/landing/FeatureStrip";
import { FreshMarquee } from "@/components/landing/FreshMarquee";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { FaqAccordion } from "@/components/landing/FaqAccordion";
import { StickyCta } from "@/components/landing/StickyCta";
import { ScrollProgress } from "@/components/landing/ScrollProgress";
import { ScrollTop } from "@/components/landing/ScrollTop";
import { ExamConstellation } from "@/components/landing/ExamConstellation";
import { JourneyShowcase } from "@/components/landing/JourneyShowcase";
import { SpeakingShowcase } from "@/components/landing/SpeakingShowcase";
import { Reveal } from "@/components/landing/Reveal";
import { CountUp } from "@/components/landing/CountUp";
import { createClient } from "@/lib/supabase/server";

// The public landing page (logged-out). An animated, proof-led explainer in the
// warm-paper "Watch it teach you" style: a self-marking Live Mark demo (with
// per-exam tabs) proves the product, then the page explains its breadth (real
// exams, skills, levels, languages), its loop (pick -> sit -> review), and its
// depth (the journey loop, the speaking examiner). All motion is decorative,
// transform/opacity only, and degrades under prefers-reduced-motion. No
// fabricated metrics. Logged-in users are redirected to /dashboard below.

const STATS: { value: number | string; suffix?: string; label: string; sub: string; color: string }[] = [
  { value: 9, label: "Exams", sub: "and counting", color: "#5D7052" },
  { value: 3, label: "Languages", sub: "EN · ES · FR", color: "#C18C5D" },
  { value: 4, label: "Skills", sub: "All covered", color: "#183F73" },
  { value: "A1–C2", label: "Levels", sub: "One platform", color: "#5D7052" },
];

function ArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <main className="app-page relative">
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
            { shape: 2, color: "#C18C5D", size: 420, top: "150px", right: "-150px", opacity: 0.13 },
            { shape: 3, color: "#183F73", size: 340, top: "300px", left: "26%", opacity: 0.08 },
          ]}
        />
      </div>
      <ScrollTop />
      <ScrollProgress />
      <NavPill
        flushTop
        links={[{ href: "/", label: "Home" }]}
        rightSlot={
          <>
            <Link
              href="/login"
              className="border-b-0 whitespace-nowrap px-2 text-sm font-bold text-[#2C2C24]/80 hover:text-[#5D7052] sm:px-3"
            >
              Log in
            </Link>
            <Link href="/signup">
              <Button size="sm">Sign up</Button>
            </Link>
          </>
        }
      />

      {/* ───────────────── Hero ───────────────── */}
      {/* Tight top padding (override the `lg` preset's 80px) so the hero content
          sits just under the flush nav with no dead band above it; keep the
          generous bottom padding. `!` because cn() is a plain join, not merge. */}
      <Section maxWidth="2xl" spacing="lg" className="overflow-hidden !pt-4 md:!pt-6">
        <HeroOrbs />
        <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.25fr] lg:gap-20">
          {/* Left — the promise, explained */}
          <div className="reveal" style={{ "--reveal-delay": "0.05s" } as CSSProperties}>
            <p className="eyebrow mb-5">Live paper</p>
            <h1 className="mb-6 font-display text-5xl font-bold leading-[1.04] tracking-tight text-[#2C2C24] md:text-6xl lg:text-7xl">
              Watch it <span className="text-[#5D7052]">teach</span> you.
            </h1>
            <p className="lede mb-5 max-w-md">It marks. It explains. You improve.</p>
            <p className="mb-7 max-w-md text-sm text-[#78786C]">
              Full exam papers for 9 exams across English, Spanish, and French — generated fresh, marked the
              moment you finish, and explained so the lesson sticks.
            </p>
            <div className="mb-8">
              <ScopeChips />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/signup">
                <Button size="lg">
                  Start practising
                  <ArrowIcon />
                </Button>
              </Link>
              {/* "See how it works" — native smooth-scroll to the flow section. */}
              <a
                href="#how-it-works"
                className="group inline-flex items-center gap-2.5 text-sm font-bold text-[#5C5C50] transition-colors hover:text-[#5D7052]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DED8CF] bg-[#FFFDF8] text-[#5D7052] transition-all duration-300 group-hover:scale-105 group-hover:border-[#5D7052]/40 group-hover:shadow-[0_8px_20px_-8px_rgba(93,112,82,0.4)]">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
                See how it works
              </a>
            </div>

            {/* Static breadth strip — reads well even with motion off: the four
                skills and three languages, separated from the CTAs by a hairline. */}
            <div className="mt-9 border-t border-dashed border-[#E6DCCD] pt-7">
              <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#A6A192]">
                    Every skill
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {["Reading", "Writing", "Listening", "Speaking"].map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-[#E6DCCD] bg-[#FEFEFA] px-3 py-1 text-[12px] font-semibold text-[#5C5C50]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#A6A192]">
                    Three languages
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-[15px] font-semibold text-[#5C5C50]">
                    <span>English</span>
                    <span className="text-[#D8D0C2]">·</span>
                    <span>Español</span>
                    <span className="text-[#D8D0C2]">·</span>
                    <span>Français</span>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-7 text-[13px] text-[#A6A192]">
              Already practising?{" "}
              <Link href="/login" className="font-semibold text-[#5D7052] hover:text-[#486040]">
                Log in
              </Link>
            </p>
          </div>

          {/* Right — the proof: the self-marking demo IS the hero animation
              (purpose = explanation). No fabricated readiness metric. */}
          <div
            className="reveal flex justify-center lg:justify-end"
            style={{ "--reveal-delay": "0.2s" } as CSSProperties}
          >
            <LiveMarkDemo />
          </div>
        </div>
      </Section>

      {/* ───────────────── Built for real exams ───────────────── */}
      <Section maxWidth="2xl" spacing="default">
        <Reveal className="mb-8 text-center">
          <p className="eyebrow">Built for real exams</p>
        </Reveal>
        <ExamConstellation />
      </Section>

      {/* ───────────────── The value loop ───────────────── */}
      <Section maxWidth="xl" spacing="sm">
        <FeatureStrip />
      </Section>

      {/* ───────────────── Fresh every time (marquee) ───────────────── */}
      <Section maxWidth="3xl" spacing="sm">
        <Reveal className="mb-6 text-center">
          <p className="eyebrow">Fresh every time — nothing to memorize</p>
        </Reveal>
        <FreshMarquee />
      </Section>

      {/* ───────────────── How it works ───────────────── */}
      <Section maxWidth="2xl" spacing="default" id="how-it-works" className="scroll-mt-24">
        <Reveal className="mb-10 text-center">
          <p className="eyebrow mb-3">How it works</p>
          <h2 className="mx-auto max-w-2xl font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            Three steps, then again.
          </h2>
        </Reveal>
        <HowItWorks />
      </Section>

      {/* ───────────────── Your journey, one paper ───────────────── */}
      <Section maxWidth="2xl" spacing="default">
        <Reveal className="mb-10">
          <p className="eyebrow mb-3">Your journey, one paper</p>
          <h2 className="max-w-2xl font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            Every paper turns into progress.
          </h2>
        </Reveal>
        <JourneyShowcase />
      </Section>

      {/* ───────────────── Speaking that speaks back ───────────────── */}
      <Section maxWidth="2xl" tone="stone" spacing="default">
        <Reveal className="mb-10">
          <p className="eyebrow mb-3">Speaking that speaks back</p>
          <h2 className="max-w-2xl font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            A live examiner, scoring every sound.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <SpeakingShowcase />
        </Reveal>
      </Section>

      {/* ───────────────── Differentiator band ───────────────── */}
      <Section maxWidth="xl" tone="moss" spacing="lg">
        <Reveal className="text-center">
          <p className="mx-auto max-w-3xl font-display text-2xl font-semibold leading-snug tracking-tight md:text-[2rem]">
            Not a question bank. Every paper is written fresh and marked to the real scheme.
          </p>
        </Reveal>
      </Section>

      {/* ───────────────── Scope stats ───────────────── */}
      <Section maxWidth="xl" spacing="default">
        <Reveal>
          <div className="grid grid-cols-2 gap-6 rounded-[2rem] border border-[#E6DCCD] bg-[#FEFEFA] px-6 py-10 md:grid-cols-4 md:px-10">
            {STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-display text-4xl font-bold md:text-5xl" style={{ color: stat.color }}>
                  {typeof stat.value === "number" ? <CountUp value={stat.value} suffix={stat.suffix} /> : stat.value}
                </p>
                <p className="mt-2 text-sm font-bold text-[#2C2C24]">{stat.label}</p>
                <p className="text-xs text-[#A6A192]">{stat.sub}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      {/* ───────────────── FAQ ───────────────── */}
      <Section maxWidth="xl" spacing="default">
        <Reveal className="mb-10 text-center">
          <p className="eyebrow mb-3">Questions, answered</p>
          <h2 className="mx-auto max-w-2xl font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            Everything you might ask.
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <FaqAccordion />
        </Reveal>
      </Section>

      {/* ───────────────── Close (conversion) ───────────────── */}
      <Section maxWidth="xl" spacing="lg" className="overflow-hidden">
        <BlobField
          animate
          blobs={[
            { shape: 4, color: "#5D7052", size: 460, top: "-120px", right: "-120px", opacity: 0.16 },
            { shape: 1, color: "#C18C5D", size: 360, bottom: "-160px", left: "-100px", opacity: 0.16 },
          ]}
        />
        <Reveal className="text-center">
          <p className="eyebrow mb-3">Ready when you are</p>
          <h2 className="mx-auto mb-5 max-w-2xl font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            Practice with purpose.
            <br />
            Progress you can <span className="text-[#5D7052]">feel</span>.
          </h2>
          <p className="lede mx-auto mb-8 max-w-xl">Every exam. Every level. Marked the moment you finish.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <Button size="lg">
                Start your first paper — free
                <ArrowIcon />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="ghost" size="lg">
                I already have an account
              </Button>
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.12} className="mt-14">
          <p className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-display text-[15px] font-semibold tracking-wide text-[#BBB4A6]">
            {["KET", "PET", "FCE", "CAE", "CPE", "IELTS", "TOEFL", "DELE", "DELF"].map((code) => (
              <span key={code}>{code}</span>
            ))}
          </p>
        </Reveal>
      </Section>

      <footer className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-dashed border-[#DED8CF] py-10 text-xs text-[#78786C]">
          <span className="font-display text-base italic text-[#2C2C24]">Nexus Work</span>
          <span>Independent exam practice for Cambridge, IELTS, TOEFL, DELE &amp; DELF</span>
        </div>
      </footer>

      <StickyCta />
    </main>
  );
}
