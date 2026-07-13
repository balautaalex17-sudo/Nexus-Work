"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import type { Exam } from "@/lib/exercises/types";
import { EXAM_REGISTRY } from "@/lib/exams/registry";
import { EXAM_FAMILIES, catalogPartsForExam } from "@/lib/exams/partCatalog";
import { startMockAction } from "@/actions/mock";

export function MockPicker() {
  const router = useRouter();
  const t = useTranslations("practice.mock");
  const tp = useTranslations("practice");
  const [exam, setExam] = useState<Exam>("FCE");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // The reading paper is "Reading & Use of English" only for exams that HAVE the
  // UoE parts (Cambridge). IELTS/DELE/DELF/TOEFL have reading tasks but no UoE, so
  // their reading template reads plainly "Reading".
  const hasUoe = useMemo(
    () => catalogPartsForExam(exam).some((p) => p.group === "useOfEnglish"),
    [exam],
  );
  const templates = [
    {
      id: "reading_uoe",
      titleKey: hasUoe ? "readingUoe" : "reading",
      blurbKey: hasUoe ? "readingUoeBlurb" : "readingBlurb",
      metaKey: "readingUoeMeta",
    },
    { id: "listening", titleKey: "listening", blurbKey: "listeningBlurb", metaKey: "listeningMeta" },
    { id: "writing", titleKey: "writing", blurbKey: "writingBlurb", metaKey: "writingMeta" },
    { id: "full", titleKey: "full", blurbKey: "fullBlurb", metaKey: "fullMeta" },
  ];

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
    <Section maxWidth="2xl" spacing="sm">
      <Link href="/practice" className="begin-button !px-5 !py-2 !text-xs mb-6">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {tp("backToPractice")}
      </Link>
      <p className="eyebrow mb-3">{t("eyebrow")}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-3">
        {t("heading")}
      </h1>
      <p className="lede mb-10">{t("lede")}</p>

      <div className="mb-10 space-y-6">
        <p className="eyebrow">{t("levelLabel")}</p>
        {EXAM_FAMILIES.map((family) => (
          <div key={family.labelKey}>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#676256]">
              {tp(family.labelKey)}
            </p>
            <div className="flex flex-wrap gap-3">
              {family.exams.map((id) => {
                const isSel = exam === id;
                const meta = EXAM_REGISTRY[id].display;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setExam(id)}
                    className={`rounded-full border px-5 py-3 text-left transition-all duration-200 ease-organic ${
                      isSel
                        ? "border-[#5D7052] bg-[#5D7052] text-[#F3F4F1] shadow-soft"
                        : "border-[#DED8CF]/70 bg-white/60 text-[#4A4A40] hover:border-[#5D7052]/50"
                    }`}
                  >
                    <span className="font-display text-lg font-bold">{meta.title}</span>
                    <span className="ml-2 text-xs opacity-80">{meta.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {pending ? (
        <div className="mb-6 flex items-center gap-3 rounded-full border border-[#DED8CF]/60 bg-white/80 px-6 py-3 text-sm text-[#676256] shadow-soft">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#5D7052]" />
          {t("generating")}
        </div>
      ) : null}
      {error ? (
        <div className="mb-6 rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        {templates.map((template, i) => (
          <Card key={template.id} shapeIndex={i + 1} className="flex h-full flex-col p-6">
            <p className="eyebrow mb-1">{t(`templates.${template.metaKey}`)}</p>
            <h2 className="font-display text-2xl text-[#2C2C24]">{t(`templates.${template.titleKey}`)}</h2>
            <p className="mt-2 flex-1 text-sm text-[#676256]">{t(`templates.${template.blurbKey}`)}</p>
            <div className="mt-5">
              <Button size="sm" onClick={() => start(template.id)} disabled={pending}>
                {t("startMock", { exam: EXAM_REGISTRY[exam].display.title })}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </Section>
  );
}
