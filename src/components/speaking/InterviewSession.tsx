"use client";

import { useRef, useState } from "react";
import Link from "next/link";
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

const PART_LABELS = ["Part 1 · Interview", "Part 2 · Long turn", "Part 3 · Collaborative", "Part 4 · Discussion"];

export function InterviewSession({ parts }: { parts: SpeakingExercise[] }) {
  const [current, setCurrent] = useState(0);
  const [results, setResults] = useState<PartResult[]>([]);
  const [done, setDone] = useState(false);
  // Guard against a part reporting completion twice (e.g. a failed grade then a
  // successful retry) double-counting it in the summary.
  const completedRef = useRef<Set<number>>(new Set());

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
        <p className="eyebrow mb-2">Interview complete</p>
        <h2 className="font-display text-4xl font-bold text-[#183F73]">{pct}%</h2>
        <p className="mt-1 text-[#78786C]">
          {totalScore} / {totalMax} across all four parts.
        </p>
        <div className="mt-6 space-y-2 text-left">
          {results.map((r, i) => (
            <Link
              key={r.id}
              href={`/dashboard/speaking/${r.id}`}
              className="flex items-center justify-between rounded-xl border border-[#DED8CF] bg-white/70 px-4 py-3 transition-transform hover:-translate-y-0.5"
            >
              <span className="font-semibold text-[#2C2C24]">{PART_LABELS[i] ?? `Part ${i + 1}`}</span>
              <span className="font-display font-bold text-[#5D7052]">
                {r.total} / {r.max} →
              </span>
            </Link>
          ))}
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard/today">
            <Button>Back to focus</Button>
          </Link>
          <Link href="/practice/speaking-interview">
            <Button variant="outline">New interview</Button>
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
                  : "bg-[#EDE7DC] text-[#78786C]"
            }`}
          >
            {PART_LABELS[i] ?? `Part ${i + 1}`}
          </span>
        ))}
      </div>
      {/* Remount per part so each runs a fresh Speaking session. */}
      <Speaking
        key={current}
        exercise={parts[current]}
        mode="active"
        onSpeakingComplete={handleComplete}
      />
    </div>
  );
}
