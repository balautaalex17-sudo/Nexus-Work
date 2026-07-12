"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import type { Exam, PartId } from "@/lib/exercises/types";
import { EXAM_REGISTRY } from "@/lib/exams/registry";
import {
  EXAM_FAMILIES,
  PART_CATALOG,
  catalogPartsForExam,
  type CatalogPart,
  type PartGroupKey,
} from "@/lib/exams/partCatalog";
import { isWritingPart, writingExamSpec, type WritingPartId } from "@/lib/exercises/writing";
import { saveCustomTestAction, deleteCustomTestAction, type SavedCustomTest } from "@/actions/customTests";
import { startCustomTestAction } from "@/actions/mock";

// Custom tests bundle reading / Use of English / listening / writing parts of ANY
// exam. Speaking is exercised via the dedicated Speaking lab (it runs a live flow,
// not a discrete auto-submit), so it is intentionally excluded here.
const GROUP_ORDER: PartGroupKey[] = ["useOfEnglish", "reading", "writing", "listening"];
const CATALOG_BY_ID: Record<string, CatalogPart> = Object.fromEntries(
  PART_CATALOG.map((p) => [p.id, p]),
);

export function CustomTestBuilder({ savedTests }: { savedTests: SavedCustomTest[] }) {
  const router = useRouter();
  const t = useTranslations("practice");
  const [exam, setExam] = useState<Exam>("FCE");
  const [selected, setSelected] = useState<Set<string>>(new Set(["part1"]));
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Parts this exam can bundle into a custom test (speaking excluded — custom
  // tests auto-submit, so the live speaking flow can't run here).
  const buildableParts = useMemo(
    () => catalogPartsForExam(exam).filter((p) => p.group !== "speaking"),
    [exam],
  );

  // Reset the selection to a valid default whenever the exam changes, so parts
  // from a previous exam never linger (part slugs differ across exam families).
  useEffect(() => {
    const first = buildableParts[0]?.id;
    setSelected(new Set(first ? [first] : []));
  }, [buildableParts]);

  // Resolve the display label + name for a part. Writing part names are
  // CEFR-specific and come from the exam spec; everything else uses partNames.
  const partView = (p: CatalogPart) => {
    if (isWritingPart(p.id)) {
      const spec = writingExamSpec(exam, p.id as WritingPartId);
      return { id: p.id, label: spec.selectorLabel, name: spec.selectorName };
    }
    return { id: p.id, label: p.label, name: t(`partNames.${p.nameKey}`) };
  };

  const groups = GROUP_ORDER.map((g) => ({
    group: g,
    parts: buildableParts.filter((p) => p.group === g),
  })).filter((x) => x.parts.length > 0);

  const orderedSelected = useMemo(
    () => buildableParts.filter((p) => selected.has(p.id)).map((p) => p.id),
    [buildableParts, selected],
  );
  const canSave = name.trim().length > 0 && orderedSelected.length > 0 && !pending;

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const save = () => {
    if (!canSave) return;
    setError(null);
    startTransition(async () => {
      const res = await saveCustomTestAction({
        name: name.trim(),
        definition: { exam, parts: orderedSelected.map((part) => ({ part: part as PartId })) },
      });
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setName("");
      router.refresh();
    });
  };

  const launch = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await startCustomTestAction({ customTestId: id });
      if ("error" in res) {
        setError(res.error);
        return;
      }
      router.push(`/mock/${res.sessionId}`);
    });
  };

  const remove = (id: string) => {
    setError(null);
    startTransition(async () => {
      const res = await deleteCustomTestAction({ id });
      if ("error" in res) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <Section maxWidth="2xl" spacing="sm">
      <Link href="/practice" className="begin-button !px-5 !py-2 !text-xs mb-6">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToPractice")}
      </Link>
      <p className="eyebrow mb-3">{t("builder.eyebrow")}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-3">
        {t("builder.heading")}
      </h1>
      <p className="lede mb-10">{t("builder.lede")}</p>

      <div className="mb-10 space-y-6">
        <p className="eyebrow">{t("builder.levelLabel")}</p>
        {EXAM_FAMILIES.map((family) => (
          <div key={family.labelKey}>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#676256]">
              {t(family.labelKey)}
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

      <div className="mb-10">
        <p className="eyebrow mb-4">{t("builder.partsSelected", { count: orderedSelected.length })}</p>
        {groups.map((group) => (
          <div key={group.group} className="mb-6 last:mb-0">
            <p className="font-display text-lg text-[#4A4A40] mb-3">{t(`groups.${group.group}`)}</p>
            <div className="grid gap-3 md:grid-cols-2">
              {group.parts.map((p) => {
                const view = partView(p);
                const isSel = selected.has(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggle(p.id)}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all duration-200 ease-organic ${
                      isSel
                        ? "border-[#5D7052] bg-[#5D7052]/5 shadow-soft"
                        : "border-[#DED8CF]/60 bg-white/60 hover:border-[#5D7052]/50"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${
                        isSel ? "border-[#5D7052] bg-[#5D7052]" : "border-[#DED8CF]"
                      }`}
                    >
                      {isSel ? (
                        <HugeiconsIcon icon={Tick01Icon} size={12} strokeWidth={2} className="text-[#F3F4F1]" aria-hidden />
                      ) : null}
                    </span>
                    <span>
                      <span className="block text-xs uppercase tracking-widest font-bold text-[#8F5E35]">
                        {view.label}
                      </span>
                      <span className="block text-[#2C2C24]">{view.name}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder={t("builder.namePlaceholder")}
          className="flex-1 min-w-[220px] rounded-full border border-[#DED8CF] bg-white/80 px-5 py-3 text-[#2C2C24] outline-none focus:border-[#5D7052]"
        />
        <Button onClick={save} disabled={!canSave}>
          {pending ? t("builder.saving") : t("builder.saveTest")}
        </Button>
      </div>

      {error ? (
        <div className="mb-6 rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </div>
      ) : null}

      <div>
        <p className="eyebrow mb-4">{t("builder.savedTests")}</p>
        {savedTests.length === 0 ? (
          <p className="text-sm text-[#676256]">{t("builder.noSavedTests")}</p>
        ) : (
          <div className="space-y-3">
            {savedTests.map((test) => (
              <Card key={test.id} shapeIndex={1} className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-xl text-[#2C2C24]">{test.name}</p>
                  <p className="mt-1 text-sm text-[#676256]">
                    {EXAM_REGISTRY[test.definition.exam].display.title} ·{" "}
                    {test.definition.parts
                      .map((p) => {
                        const c = CATALOG_BY_ID[p.part];
                        return c ? `${t(`groups.${c.group}`)} · ${c.label}` : p.part;
                      })
                      .join(", ")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => launch(test.id)} disabled={pending}>
                    {t("builder.launch")}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(test.id)} disabled={pending}>
                    {t("builder.delete")}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}
