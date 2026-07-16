"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Speaking } from "@/components/exercises/Speaking";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { SpeakingExercise } from "@/lib/exercises/types";

// End-to-end interview: runs the four speaking parts in sequence using the
// existing Speaking session (via its onSpeakingComplete callback) and shows a
// combined summary at the end. Each part is still graded + stored as its own
// attempt; the summary aggregates and links to them.

interface PartResult {
  id: string;
  total: number;
  max: number;
}

export function InterviewSession({ parts }: { parts: SpeakingExercise[] }) {
  const t = useTranslations("practice.lab");
  const [current, setCurrent] = useState(0);
  const [results, setResults] = useState<PartResult[]>([]);
  const [done, setDone] = useState(false);
  // Guard against a part reporting completion twice (e.g. a failed grade then a
  // successful retry) double-counting it in the summary.
  const completedRef = useRef<Set<number>>(new Set());

  const partLabel = (i: number) =>
    i < 4 ? t(`interview.part${i + 1}`) : t("interview.partN", { n: i + 1 });

  const handleComplete = (res: PartResult) => {
    if (completedRef.current.has(current)) return;
    completedRef.current.add(current);
    setResults((prev) => [...prev, res]);
    if (current + 1 < parts.length) {
      setCurrent(current + 1);
    } else {
      setDone(true);
    }
  };

  if (done) {
    const totalScore = results.reduce((s, r) => s + r.total, 0);
    const totalMax = results.reduce((s, r) => s + r.max, 0);
    const pct = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;
    return (
      <Card shapeIndex={1} className="px-6 py-8 text-center">
        <p className="eyebrow mb-2">{t("interview.complete")}</p>
        <h2 className="font-display text-4xl font-bold text-[#183F73]">{pct}%</h2>
        <p className="mt-1 text-[#676256]">
          {t("interview.acrossAll", { score: totalScore, max: totalMax })}
        </p>
        <div className="mt-6 space-y-2 text-left">
          {results.map((r, i) => (
            <Link
              key={r.id}
              href={`/dashboard/speaking/${r.id}`}
              className="flex items-center justify-between rounded-xl border border-[#DED8CF] bg-white/70 px-4 py-3 transition-transform hover:-translate-y-0.5"
            >
              <span className="font-semibold text-[#2C2C24]">{partLabel(i)}</span>
              <span className="font-display font-bold text-[#5D7052]">
                {r.total} / {r.max} →
              </span>
            </Link>
          ))}
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard/mistakes">
            <Button>{t("interview.backToFocus")}</Button>
          </Link>
          <Link href="/practice/speaking-interview">
            <Button variant="outline">{t("interview.newInterview")}</Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {parts.map((_, i) => (
          <span
            key={i}
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              i < current
                ? "bg-[#5D7052]/15 text-[#5D7052]"
                : i === current
                  ? "bg-[#183F73]/10 text-[#183F73]"
                  : "bg-[#EDE7DC] text-[#676256]"
            }`}
          >
            {partLabel(i)}
          </span>
        ))}
      </div>
      {/* Remount per part so each runs a fresh Speaking session. */}
      <Speaking
        key={current}
        exercise={parts[current]}
        mode="active"
        sessionMode="exam"
        onSpeakingComplete={handleComplete}
      />
    </div>
  );
}
