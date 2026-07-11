"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { analyzeMistakePatternsAction, type MistakePatternsResult } from "@/actions/study";
import { Button } from "@/components/ui/Button";

// "Your patterns" panel: on demand (to keep the AI call off every page load),
// classifies recent mistakes into named categories, shows a short summary, and
// offers a one-tap drill per pattern (a fresh paper on that part — U5). Framed
// as "you may be struggling with…" since tags are advisory.
export function PatternSummary() {
  const t = useTranslations("dashboard.patterns");
  const [result, setResult] = useState<MistakePatternsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const analyse = () => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await analyzeMistakePatternsAction();
        setResult(res);
      } catch {
        setError(t("error"));
      }
    });
  };

  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-1">{t("eyebrow")}</p>
          <h3 className="font-display text-2xl text-[#2C2C24]">{t("title")}</h3>
          <p className="mt-1 max-w-xl text-sm text-[#676256]">{t("description")}</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={analyse} disabled={pending}>
          {pending ? t("analysing") : result ? t("reAnalyse") : t("findPatterns")}
        </Button>
      </div>

      {error ? (
        <p className="mt-4 rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-4 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </p>
      ) : null}

      {result ? (
        result.groups.length === 0 ? (
          <p className="mt-5 text-sm text-[#676256]">{t("noPattern")}</p>
        ) : (
          <>
            {result.summary ? (
              <p className="mt-5 rounded-md border border-[#5D7052]/20 bg-[#5D7052]/5 px-4 py-3 text-sm text-[#4A4A40]">
                {result.summary}
              </p>
            ) : null}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {result.groups.map((g) => (
                <div key={g.category} className="rounded-xl border border-[#DED8CF] bg-white/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#2C2C24]">{g.label}</p>
                    <span className="rounded-full bg-[#E6DCCD] px-2 py-0.5 text-xs font-bold text-[#4A4A40]">
                      {g.count}
                    </span>
                  </div>
                  {g.examples.length > 0 ? (
                    <p className="mt-1 text-xs text-[#676256]">{t("examples", { examples: g.examples.join(", ") })}</p>
                  ) : null}
                  <Link
                    href={`/practice/${g.sampleExam}/${g.samplePart}`}
                    className="mt-3 inline-block text-sm font-bold text-[#5D7052]"
                  >
                    {t("drillThis")}
                  </Link>
                </div>
              ))}
            </div>
          </>
        )
      ) : null}
    </div>
  );
}
