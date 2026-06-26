import type { CSSProperties } from "react";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { DailyGoalRing } from "@/components/learn/DailyGoalRing";
import { LevelPortrait } from "@/components/learn/LevelPortrait";
import { PushOptIn } from "@/components/learn/PushOptIn";
import { SessionEntry } from "@/components/learn/SessionEntry";
import { SinceYouWereGone } from "@/components/learn/SinceYouWereGone";
import { StreakBadge } from "@/components/learn/StreakBadge";
import { VocabHorizon } from "@/components/learn/VocabHorizon";
import { learnHome } from "@/lib/teaching/stub";

export const metadata = { title: "Learn — Nexus Work" };

const delay = (s: number) => ({ "--reveal-delay": `${s}s` }) as CSSProperties;

export default function LearnHome() {
  const h = learnHome;

  return (
    <div className="relative">
      <BlobField
        animate
        blobs={[
          { color: "#5D7052", size: 440, top: "-8%", left: "-10%", opacity: 0.1, shape: 0 },
          { color: "#C18C5D", size: 360, bottom: "0%", right: "-8%", opacity: 0.1, shape: 2 },
          { color: "#183F73", size: 280, top: "38%", right: "22%", opacity: 0.06, shape: 4 },
        ]}
      />

      <Section maxWidth="lg" className="space-y-8">
        <header className="reveal" style={delay(0)}>
          <p className="eyebrow">Teaching mode</p>
          <h1 className="font-display text-[var(--text-4xl)] font-bold leading-[1.05] text-[#2C2C24]">
            Ready for a few minutes?
          </h1>
          <p className="lede mt-2">
            Today is a short, gentle session — read a little, talk a little, and lock in a handful of
            new words. That’s all it takes to keep moving.
          </p>
        </header>

        <div className="reveal" style={delay(0.08)}>
          <SessionEntry topic={h.todayTopic} minutes={h.todayMinutes} />
        </div>

        <div className="reveal flex flex-wrap items-center gap-4" style={delay(0.16)}>
          <StreakBadge streak={h.streak} atRisk={h.atRisk} freezeTokens={h.freezeTokens} />
          <DailyGoalRing done={h.goalDone} target={h.goalTarget} />
        </div>

        <Card className="reveal" shapeIndex={1} style={delay(0.24)}>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex flex-none justify-center">
              <VocabHorizon words={h.eRVS} calibrating={h.eRVSCalibrating} />
            </div>
            <div className="flex-1 space-y-5">
              <div>
                <p className="eyebrow">Your vocabulary</p>
                <p className="font-display text-2xl font-bold text-[#2C2C24]">
                  {h.wordsKnown.toLocaleString()} words{" "}
                  <span className="text-sm font-semibold text-[#5D7052]">+{h.wordsKnownDelta} this week</span>
                </p>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-[#78786C]">Level {h.level}</p>
                <LevelPortrait level={h.level} progress={h.levelProgress} />
              </div>
            </div>
          </div>
        </Card>

        <div className="reveal grid gap-4 sm:grid-cols-2" style={delay(0.32)}>
          <SinceYouWereGone items={h.recap} />
          <PushOptIn />
        </div>
      </Section>
    </div>
  );
}
