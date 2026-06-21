"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { submitPlacementAction } from "@/actions/placement";
import { PLACEMENT_ITEMS } from "@/lib/placement/bank";
import type { PlacementResult } from "@/lib/placement/scoring";
import { Button } from "@/components/ui/Button";

export function PlacementRunner() {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === PLACEMENT_ITEMS.length;

  const select = (id: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitPlacementAction({ answers });
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setResult(res.result);
    });
  };

  const orderedBreakdown = useMemo(() => result?.breakdown ?? [], [result]);

  if (result) {
    return (
      <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 md:p-8">
        <p className="eyebrow mb-2">Your estimated level</p>
        <p className="font-display text-6xl font-bold text-[#183F73]">{result.level}</p>
        <p className="mt-2 text-[#78786C]">
          {result.correctCount} of {result.total} correct. This is a quick starting estimate — you
          can change it any time in Settings.
        </p>

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {orderedBreakdown.map((b) => (
            <div
              key={b.level}
              className="flex items-center justify-between rounded-md border border-[#DED8CF] bg-white/70 px-4 py-2"
            >
              <span className="font-bold text-[#2C2C24]">{b.level}</span>
              <span className="font-display font-bold text-[#4A4A40]">
                {b.correct}/{b.total}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/dashboard/diagnostics">
            <Button>See your diagnostics</Button>
          </Link>
          <Link href="/practice">
            <Button variant="outline">Start practising</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="space-y-5">
        {PLACEMENT_ITEMS.map((item, i) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[#DED8CF] bg-white/60 p-5"
          >
            <p className="mb-3 font-bold text-[#2C2C24]">
              <span className="mr-2 text-[#78786C]">{i + 1}.</span>
              {item.prompt}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {item.options.map((option) => {
                const selected = answers[item.id] === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => select(item.id, option)}
                    aria-pressed={selected}
                    className={`rounded-md border px-4 py-2.5 text-left text-sm transition-colors ${
                      selected
                        ? "border-[#183F73] bg-[#183F73]/8 font-bold text-[#183F73]"
                        : "border-[#DED8CF] bg-white text-[#4A4A40] hover:border-[#183F73]/50"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {error ? (
        <p className="mt-4 rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-4 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="button" onClick={submit} disabled={!allAnswered || pending}>
          {pending ? "Scoring..." : "Get my level"}
        </Button>
        <span className="text-sm text-[#78786C]">
          {answeredCount} of {PLACEMENT_ITEMS.length} answered
        </span>
      </div>
    </div>
  );
}
