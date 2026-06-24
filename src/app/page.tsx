import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { NavPill } from "@/components/ui/NavPill";
import { LiveMarkDemo } from "@/components/landing/LiveMarkDemo";
import { ScopeChips } from "@/components/landing/ScopeChips";
import { ExamConstellation } from "@/components/landing/ExamConstellation";
import { JourneyShowcase } from "@/components/landing/JourneyShowcase";
import { SpeakingShowcase } from "@/components/landing/SpeakingShowcase";
import { Reveal } from "@/components/landing/Reveal";
import { CountUp } from "@/components/landing/CountUp";
import { createClient } from "@/lib/supabase/server";

// The public landing page (logged-out). An animated, proof-led explainer in the
// warm-paper "Watch it teach you" style: a self-marking Live Mark demo proves
// the product, then the page explains its breadth (real exams, skills, levels,
// languages) and depth (the journey loop, the speaking examiner). The readiness
// ring is the recurring motif (hero + close), shared with the dashboard. All
// motion is decorative and degrades under prefers-reduced-motion. Logged-in
// users are redirected to /dashboard by the server component below.

const SKILLS: { label: string; icon: ReactNode }[] = [
  {
    label: "Reading",
    icon: (
      <>
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </>
    ),
  },
  {
    label: "Listening",
    icon: (
      <>
        <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
      </>
    ),
  },
  {
    label: "Writing",
    icon: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
      </>
    ),
  },
  {
    label: "Speaking",
    icon: (
      <>
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4" />
      </>
    ),
  },
];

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
    <main className="app-page">
      <NavPill
        links={[{ href: "/", label: "Home" }]}
        rightSlot={
          <>
            <Link href="/login" className="border-b-0 px-3 text-sm font-bold text-[#2C2C24]/80 hover:text-[#5D7052]">
              Log in
            </Link>
            <Link href="/signup">
              <Button size="sm">Sign up</Button>
            </Link>
          </>
        }
      />

      {/* ───────────────── Hero ───────────────── */}
      <Section maxWidth="2xl" spacing="lg" className="overflow-hidden">
        <BlobField
          animate
          blobs={[
            { shape: 0, color: "#5D7052", size: 520, top: "-140px", left: "-160px", opacity: 0.2 },
            { shape: 2, color: "#C18C5D", size: 420, top: "120px", right: "-140px", opacity: 0.16 },
            { shape: 3, color: "#183F73", size: 360, bottom: "-180px", left: "28%", opacity: 0.1 },
          ]}
        />
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          {/* Left — the promise, explained */}
          <div className="reveal" style={{ "--reveal-delay": "0.05s" } as CSSProperties}>
            <p className="eyebrow mb-4">Live paper</p>
            <h1 className="mb-5 font-display text-5xl font-bold leading-[1.04] tracking-tight text-[#2C2C24] md:text-6xl lg:text-7xl">
              Watch it <span className="text-[#5D7052]">teach</span> you.
            </h1>
            <p className="lede mb-4 max-w-md">It marks. It explains. You improve.</p>
            <p className="mb-6 max-w-md text-sm text-[#78786C]">
              Full exam papers for 9 exams across English, Spanish, and French — generated fresh, marked the
              moment you finish, and explained so the lesson sticks.
            </p>
            <div className="mb-8">
              <ScopeChips />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/signup">
                <Button size="lg">
                  Start practising
                  <ArrowIcon />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg">
                  I already have an account
                </Button>
              </Link>
            </div>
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

      {/* ───────────────── Skills bar ───────────────── */}
      <Section maxWidth="xl" spacing="sm">
        <Reveal>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 rounded-[1.75rem] border border-[#E6DCCD] bg-[#F0EBE5]/50 px-8 py-5">
            {SKILLS.map((skill) => (
              <span key={skill.label} className="flex items-center gap-2 text-[15px] font-semibold text-[#5C5C50]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5D7052" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {skill.icon}
                </svg>
                {skill.label}
              </span>
            ))}
            <span className="h-4 w-px bg-[#DED8CF]" aria-hidden />
            <span className="text-[15px] font-semibold text-[#2C2C24]">A1–C2 · 3 languages</span>
          </div>
        </Reveal>
      </Section>

      {/* ───────────────── Your journey, one paper ───────────────── */}
      <Section maxWidth="2xl" spacing="default">
        <Reveal className="mb-10">
          <p className="eyebrow mb-3">Your journey, one paper</p>
          <h2 className="max-w-2xl font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            Every paper turns into progress.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <JourneyShowcase />
        </Reveal>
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
    </main>
  );
}
