"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import type { Exam, PartId } from "@/lib/exercises/types";
import { saveCustomTestAction, deleteCustomTestAction, type SavedCustomTest } from "@/actions/customTests";
import { startCustomTestAction } from "@/actions/mock";

// Custom tests cover reading / Use of English / listening / writing parts.
// Speaking is exercised via the dedicated Speaking lab (it runs a live flow,
// not a discrete submit), so it is intentionally not offered here.
// groupKey -> practice.groups.*, part NAMES -> practice.builder.partNames.*.
const CATALOG: {
  groupKey: "useOfEnglish" | "reading" | "writing" | "listening";
  parts: { id: PartId; label: string }[];
}[] = [
  {
    groupKey: "useOfEnglish",
    parts: [
      { id: "part1", label: "Part 1" },
      { id: "part2", label: "Part 2" },
      { id: "part3", label: "Part 3" },
      { id: "part4", label: "Part 4" },
    ],
  },
  {
    groupKey: "reading",
    parts: [
      { id: "part5", label: "Part 5" },
      { id: "part6", label: "Part 6" },
      { id: "part7", label: "Part 7" },
    ],
  },
  {
    groupKey: "writing",
    parts: [
      { id: "writing_part1", label: "Part 1" },
      { id: "writing_part2", label: "Part 2" },
    ],
  },
  {
    groupKey: "listening",
    parts: [
      { id: "listening_part1", label: "Part 1" },
      { id: "listening_part2", label: "Part 2" },
      { id: "listening_part3", label: "Part 3" },
      { id: "listening_part4", label: "Part 4" },
    ],
  },
];

const ORDERED_PART_IDS: PartId[] = CATALOG.flatMap((g) => g.parts.map((p) => p.id));

const EXAMS: { id: Exam; title: string; subtitle: string }[] = [
  { id: "KET", title: "KET", subtitle: "A2 Key" },
  { id: "PET", title: "PET", subtitle: "B1 Preliminary" },
  { id: "FCE", title: "FCE", subtitle: "B2 First" },
  { id: "CAE", title: "CAE", subtitle: "C1 Advanced" },
  { id: "CPE", title: "CPE", subtitle: "C2 Proficiency" },
];

// groupKey + the part label letter (e.g. "Part 1") for the saved-test summary.
const PART_GROUP_KEY: Record<string, { groupKey: string; label: string }> = Object.fromEntries(
  CATALOG.flatMap((g) => g.parts.map((p) => [p.id, { groupKey: g.groupKey, label: p.label }])),
);

export function CustomTestBuilder({ savedTests }: { savedTests: SavedCustomTest[] }) {
  const router = useRouter();
  const t = useTranslations("practice");
  const [exam, setExam] = useState<Exam>("FCE");
  const [selected, setSelected] = useState<Set<PartId>>(new Set(["part1", "part2", "part5"]));
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const orderedSelected = useMemo(
    () => ORDERED_PART_IDS.filter((id) => selected.has(id)),
    [selected],
  );
  const canSave = name.trim().length > 0 && orderedSelected.length > 0 && !pending;

  const toggle = (id: PartId) => {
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
        definition: { exam, parts: orderedSelected.map((part) => ({ part })) },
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
    <Section maxWidth="2xl" spacing="default">
      <p className="eyebrow mb-3">{t("builder.eyebrow")}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-3">
        {t("builder.heading")}
      </h1>
      <p className="lede mb-10">{t("builder.lede")}</p>

      <div className="mb-10">
        <p className="eyebrow mb-4">{t("builder.levelLabel")}</p>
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

      <div className="mb-10">
        <p className="eyebrow mb-4">{t("builder.partsSelected", { count: orderedSelected.length })}</p>
        {CATALOG.map((group) => (
          <div key={group.groupKey} className="mb-6 last:mb-0">
            <p className="font-display text-lg text-[#4A4A40] mb-3">{t(`groups.${group.groupKey}`)}</p>
            <div className="grid gap-3 md:grid-cols-2">
              {group.parts.map((p) => {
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
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#F3F4F1" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : null}
                    </span>
                    <span>
                      <span className="block text-xs uppercase tracking-widest font-bold text-[#C18C5D]">
                        {p.label}
                      </span>
                      <span className="block text-[#2C2C24]">{t(`builder.partNames.${p.id}`)}</span>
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
          <p className="text-sm text-[#78786C]">{t("builder.noSavedTests")}</p>
        ) : (
          <div className="space-y-3">
            {savedTests.map((test) => (
              <Card key={test.id} shapeIndex={1} className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-xl text-[#2C2C24]">{test.name}</p>
                  <p className="mt-1 text-sm text-[#78786C]">
                    {test.definition.exam} ·{" "}
                    {test.definition.parts
                      .map((p) => {
                        const g = PART_GROUP_KEY[p.part];
                        return g ? `${t(`groups.${g.groupKey}`)} · ${g.label}` : p.part;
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
