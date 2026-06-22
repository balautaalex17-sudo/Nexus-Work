"use client";

import { useMemo, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import type { Exam, Exercise } from "@/lib/exercises/types";
import { generateWordListExerciseAction } from "@/actions/customContent";
import { GeneratedExerciseRunner } from "@/components/content/GeneratedExerciseRunner";

const EXAMS: { id: Exam; title: string }[] = [
  { id: "KET", title: "KET" },
  { id: "PET", title: "PET" },
  { id: "FCE", title: "FCE" },
  { id: "CAE", title: "CAE" },
  { id: "CPE", title: "CPE" },
];

const REQUIRED = 8;

// Split on newlines, commas, or semicolons; trim; drop empties; dedupe (case-insensitive).
function parseWords(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const piece of raw.split(/[\n,;]+/)) {
    const w = piece.trim();
    if (!w || w.length > 40) continue;
    const key = w.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(w);
  }
  return out;
}

export function WordListForm() {
  const t = useTranslations("practice.wordList");
  const [exam, setExam] = useState<Exam>("FCE");
  const [raw, setRaw] = useState("");
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const words = useMemo(() => parseWords(raw), [raw]);

  if (exercise) {
    return (
      <div>
        <div className="mx-auto mb-4 flex w-full max-w-[960px] justify-center">
          <Button type="button" variant="ghost" size="sm" onClick={() => setExercise(null)}>
            {t("drillDifferent")}
          </Button>
        </div>
        <GeneratedExerciseRunner exercise={exercise} />
      </div>
    );
  }

  const generate = () => {
    if (words.length < REQUIRED) {
      setError(t("enterAtLeast", { required: REQUIRED }));
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await generateWordListExerciseAction({ words, exam });
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setExercise(res.exercise);
    });
  };

  return (
    <Section maxWidth="2xl" spacing="default">
      <p className="eyebrow mb-3">{t("eyebrow")}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-3">
        {t("heading")}
      </h1>
      <p className="lede mb-10">{t("lede")}</p>

      <div className="mb-8">
        <p className="eyebrow mb-4">{t("levelLabel")}</p>
        <div className="flex flex-wrap gap-3">
          {EXAMS.map((option) => {
            const isSel = exam === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setExam(option.id)}
                className={`rounded-full border px-5 py-3 font-display text-lg font-bold transition-all duration-200 ease-organic ${
                  isSel
                    ? "border-[#5D7052] bg-[#5D7052] text-[#F3F4F1] shadow-soft"
                    : "border-[#DED8CF]/70 bg-white/60 text-[#4A4A40] hover:border-[#5D7052]/50"
                }`}
              >
                {option.title}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-6">
        <p className="eyebrow mb-4">{t("yourWords")}</p>
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          rows={8}
          placeholder={t("wordsPlaceholder")}
          className="w-full rounded-2xl border border-[#DED8CF] bg-white/80 px-5 py-4 text-[#2C2C24] outline-none focus:border-[#5D7052]"
        />
        <p className="mt-2 text-xs text-[#78786C]">
          {t("distinctCount", { count: words.length })}
          {words.length >= REQUIRED ? t("drillingFirstEight") : t("needMore", { required: REQUIRED })}
        </p>
      </div>

      {error ? (
        <div className="mb-6 rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </div>
      ) : null}

      <Card shapeIndex={0} className="flex flex-wrap items-center justify-between gap-4 bg-white/85 px-6 py-5">
        <p className="text-sm text-[#78786C]">
          <span className="font-bold text-[#2C2C24]">{exam}</span> · {t("vocabularyCloze")}
        </p>
        <Button onClick={generate} size="lg" disabled={pending || words.length < REQUIRED}>
          {pending ? t("building") : t("drillWords")}
        </Button>
      </Card>
    </Section>
  );
}
