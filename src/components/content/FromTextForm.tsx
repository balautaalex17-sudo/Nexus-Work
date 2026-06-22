"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import type { Exam, Exercise } from "@/lib/exercises/types";
import { generateFromTextAction } from "@/actions/customContent";
import { GeneratedExerciseRunner } from "@/components/content/GeneratedExerciseRunner";

const EXAMS: { id: Exam; title: string }[] = [
  { id: "KET", title: "KET" },
  { id: "PET", title: "PET" },
  { id: "FCE", title: "FCE" },
  { id: "CAE", title: "CAE" },
  { id: "CPE", title: "CPE" },
];

const TYPES: { id: "part5" | "part2"; label: string; blurb: string }[] = [
  { id: "part5", label: "Reading questions", blurb: "6 multiple-choice questions about your text." },
  { id: "part2", label: "Open cloze", blurb: "8 words removed from your text for you to fill in." },
];

const MIN_CHARS = 120;

export function FromTextForm() {
  const [exam, setExam] = useState<Exam>("FCE");
  const [type, setType] = useState<"part5" | "part2">("part5");
  const [text, setText] = useState("");
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (exercise) {
    return (
      <div>
        <div className="mx-auto mb-4 flex w-full max-w-[960px] justify-center">
          <Button type="button" variant="ghost" size="sm" onClick={() => setExercise(null)}>
            Start over with new text
          </Button>
        </div>
        <GeneratedExerciseRunner exercise={exercise} />
      </div>
    );
  }

  const generate = () => {
    if (text.trim().length < MIN_CHARS) {
      setError(`Paste at least a short paragraph (${MIN_CHARS}+ characters).`);
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await generateFromTextAction({ text: text.trim(), exam, part: type });
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setExercise(res.exercise);
    });
  };

  return (
    <Section maxWidth="2xl" spacing="default">
      <p className="eyebrow mb-3">Your content</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-3">
        Practise on your own text.
      </h1>
      <p className="lede mb-10">
        Paste any passage — an article, a textbook page, your own writing — and get exam-format
        practice generated from it, marked the same way as any other paper.
      </p>

      <div className="mb-8">
        <p className="eyebrow mb-4">Level</p>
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

      <div className="mb-8">
        <p className="eyebrow mb-4">Exercise type</p>
        <div className="grid gap-4 md:grid-cols-2">
          {TYPES.map((t) => {
            const isSel = type === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setType(t.id)}
                className={`rounded-2xl border px-5 py-4 text-left transition-all duration-200 ease-organic ${
                  isSel
                    ? "border-[#5D7052] bg-[#5D7052]/5 shadow-soft"
                    : "border-[#DED8CF]/60 bg-white/60 hover:border-[#5D7052]/50"
                }`}
              >
                <span className="block font-display text-lg text-[#2C2C24]">{t.label}</span>
                <span className="mt-1 block text-sm text-[#78786C]">{t.blurb}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-6">
        <p className="eyebrow mb-4">Your text</p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={4000}
          rows={10}
          placeholder="Paste a passage here (at least a short paragraph)..."
          className="w-full rounded-2xl border border-[#DED8CF] bg-white/80 px-5 py-4 text-[#2C2C24] outline-none focus:border-[#5D7052]"
        />
        <p className="mt-2 text-xs text-[#78786C]">{text.trim().length} / 4000 characters</p>
      </div>

      {error ? (
        <div className="mb-6 rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </div>
      ) : null}

      <Card shapeIndex={0} className="flex flex-wrap items-center justify-between gap-4 bg-white/85 px-6 py-5">
        <p className="text-sm text-[#78786C]">
          <span className="font-bold text-[#2C2C24]">{exam}</span> ·{" "}
          <span className="font-display italic">{TYPES.find((t) => t.id === type)?.label}</span>
        </p>
        <Button onClick={generate} size="lg" disabled={pending || text.trim().length < MIN_CHARS}>
          {pending ? "Generating..." : "Generate exercise"}
        </Button>
      </Card>
    </Section>
  );
}
