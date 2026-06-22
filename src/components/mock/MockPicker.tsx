"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import type { Exam } from "@/lib/exercises/types";
import { startMockAction } from "@/actions/mock";

const EXAMS: { id: Exam; title: string; subtitle: string }[] = [
  { id: "KET", title: "KET", subtitle: "A2 Key" },
  { id: "PET", title: "PET", subtitle: "B1 Preliminary" },
  { id: "FCE", title: "FCE", subtitle: "B2 First" },
  { id: "CAE", title: "CAE", subtitle: "C1 Advanced" },
  { id: "CPE", title: "CPE", subtitle: "C2 Proficiency" },
];

// Template title/blurb/meta come from practice.mock.templates.* at render.
const TEMPLATES = [
  { id: "reading_uoe", key: "readingUoe" },
  { id: "listening", key: "listening" },
  { id: "full", key: "full" },
];

export function MockPicker() {
  const router = useRouter();
  const t = useTranslations("practice.mock");
  const [exam, setExam] = useState<Exam>("FCE");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const start = (template: string) => {
    setError(null);
    startTransition(async () => {
      const res = await startMockAction({ exam, template });
      if ("error" in res) {
        setError(res.error);
        return;
      }
      router.push(`/mock/${res.sessionId}`);
    });
  };

  return (
    <Section maxWidth="2xl" spacing="default">
      <p className="eyebrow mb-3">{t("eyebrow")}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-3">
        {t("heading")}
      </h1>
      <p className="lede mb-10">{t("lede")}</p>

      <div className="mb-10">
        <p className="eyebrow mb-4">{t("levelLabel")}</p>
        <div className="flex flex-wrap gap-3">
          {EXAMS.map((option) => {
            const isSel = exam === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setExam(option.id)}
                className={`rounded-full border px-5 py-3 text-left transition-all duration-200 ease-organic ${
                  isSel
                    ? "border-[#5D7052] bg-[#5D7052] text-[#F3F4F1] shadow-soft"
                    : "border-[#DED8CF]/70 bg-white/60 text-[#4A4A40] hover:border-[#5D7052]/50"
                }`}
              >
                <span className="font-display text-lg font-bold">{option.title}</span>
                <span className="ml-2 text-xs opacity-80">{option.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {pending ? (
        <div className="mb-6 flex items-center gap-3 rounded-full border border-[#DED8CF]/60 bg-white/80 px-6 py-3 text-sm text-[#78786C] shadow-soft">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#5D7052]" />
          {t("generating")}
        </div>
      ) : null}
      {error ? (
        <div className="mb-6 rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-3">
        {TEMPLATES.map((template, i) => (
          <Card key={template.id} shapeIndex={i + 1} className="flex h-full flex-col p-6">
            <p className="eyebrow mb-1">{t(`templates.${template.key}Meta`)}</p>
            <h3 className="font-display text-2xl text-[#2C2C24]">{t(`templates.${template.key}`)}</h3>
            <p className="mt-2 flex-1 text-sm text-[#78786C]">{t(`templates.${template.key}Blurb`)}</p>
            <div className="mt-5">
              <Button size="sm" onClick={() => start(template.id)} disabled={pending}>
                {t("startMock", { exam })}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </Section>
  );
}
