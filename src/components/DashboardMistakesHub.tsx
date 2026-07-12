"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import type { CustomDrillSetSummary, HistoryRow, MistakeRow } from "@/actions/history";
import { AttemptDeleteButton } from "@/components/AttemptDeleteButton";
import { DrillSetDeleteButton } from "@/components/DrillSetDeleteButton";
import { MistakeLibrary } from "@/components/MistakeLibrary";
import { MistakePracticeSession } from "@/components/MistakePracticeSession";
import { SimilarMistakePracticeSession } from "@/components/SimilarMistakePracticeSession";
import { StartTour } from "@/components/tours/StartTour";
import { BlobField } from "@/components/ui/BlobField";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { PART_NAMES } from "@/lib/exercises/itemDetails";
import { EXAM_CODES, type Exam } from "@/lib/exercises/types";
import { isWritingPart, type WritingPartId, writingExamSpec } from "@/lib/exercises/writing";
import { selectReviewQueue } from "@/lib/study/reviewQueue";
import { cn } from "@/lib/utils";

type Mode = "mistakes" | "drill" | "papers" | "review";
type TabMode = "mistakes" | "drill" | "papers";
type PracticeMode = "similar" | "exact" | null;

interface DashboardMistakesHubProps {
  initialMode: Mode;
  initialLevel: Exam | null;
  initialSetId?: string;
  initialPart?: string;
  initialPracticeMode?: PracticeMode;
  mistakeLog: MistakeRow[];
  completedPapers: HistoryRow[];
  drillSets: CustomDrillSetSummary[];
}

const modeIds: TabMode[] = ["mistakes", "drill", "papers"];

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

function scorePercent(score: number, maxScore: number) {
  return maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
}

function attemptHref(paper: { id: string; part: string }) {
  return isWritingPart(paper.part)
    ? `/dashboard/writing/${paper.id}`
    : `/dashboard/history/${paper.id}`;
}

function specForWriting(exam: Exam, part: WritingPartId) {
  return writingExamSpec(exam, part);
}

function partLabel(exam: Exam, part: string) {
  if (isWritingPart(part)) return specForWriting(exam, part).selectorLabel;
  if (part === "listening_part1") return "Listening Part 1";
  return part.replace("part", "Part ");
}

function partName(exam: Exam, part: string) {
  if (isWritingPart(part)) return specForWriting(exam, part).selectorName;
  return PART_NAMES[part] ?? part;
}

function buildUrl(
  mode: Mode,
  level: Exam | null,
  setId?: string,
  practiceMode?: PracticeMode,
  part?: string,
) {
  const params = new URLSearchParams();
  if (mode !== "mistakes") params.set("mode", mode);
  if (level) params.set("level", level);
  if (setId) params.set("setId", setId);
  if (practiceMode) params.set("practice", practiceMode);
  if (part) params.set("part", part);
  const query = params.toString();
  return `/dashboard/mistakes${query ? `?${query}` : ""}`;
}

function refKey(item: { attemptId: string; itemKey: string }) {
  return `${item.attemptId}::${item.itemKey}`;
}

function HubTabs({
  activeMode,
  onChange,
}: {
  activeMode: Mode;
  onChange: (mode: Mode) => void;
}) {
  const t = useTranslations("mistakes");
  const label: Record<TabMode, string> = {
    mistakes: t("tab.mistakes"),
    drill: t("tab.drill"),
    papers: t("tab.papers"),
  };
  return (
    <div className="mt-8 flex flex-wrap gap-2 rounded-full border border-[#DED8CF]/70 bg-white/65 p-2 shadow-soft backdrop-blur">
      {modeIds.map((id) => (
        <button
          key={id}
          type="button"
          data-tour={id === "drill" ? "mist-drillsets" : undefined}
          className={cn(
            "rounded-full px-5 py-2 text-sm font-bold transition max-md:py-3",
            activeMode === id
              ? "bg-[#5D7052] text-[#F3F4F1]"
              : "text-[#4A4A40] hover:bg-[#5D7052]/10 hover:text-[#5D7052]",
          )}
          onClick={() => onChange(id)}
        >
          {label[id]}
        </button>
      ))}
    </div>
  );
}

function LevelFilter({
  activeLevel,
  onChange,
}: {
  activeLevel: Exam | null;
  onChange: (level: Exam | null) => void;
}) {
  const t = useTranslations("mistakes");
  return (
    <div className="mt-6 flex flex-wrap gap-2">
      <button
        type="button"
        className={cn(
          "rounded-full border border-[#DED8CF] px-4 py-2 text-sm font-bold transition max-md:py-3",
          !activeLevel
            ? "bg-[#2C2C24] text-[#FDFCF8]"
            : "bg-white/70 text-[#4A4A40] hover:bg-[#E6DCCD]",
        )}
        onClick={() => onChange(null)}
      >
        {t("filter.allLevels")}
      </button>
      {EXAM_CODES.map((exam) => (
        <button
          key={exam}
          type="button"
          className={cn(
            "rounded-full border border-[#DED8CF] px-4 py-2 text-sm font-bold transition max-md:py-3",
            activeLevel === exam
              ? "bg-[#2C2C24] text-[#FDFCF8]"
              : "bg-white/70 text-[#4A4A40] hover:bg-[#E6DCCD]",
          )}
          onClick={() => onChange(exam)}
        >
          {exam.replace(/_/g, " ")}
        </button>
      ))}
    </div>
  );
}

export function DashboardMistakesHub({
  initialMode,
  initialLevel,
  initialSetId,
  initialPart,
  initialPracticeMode,
  mistakeLog,
  completedPapers,
  drillSets,
}: DashboardMistakesHubProps) {
  const t = useTranslations("mistakes");
  const [mode, setMode] = useState<Mode>(initialMode);
  const [level, setLevel] = useState<Exam | null>(initialLevel);
  const [setId, setSetId] = useState<string | undefined>(initialSetId);
  const [part, setPart] = useState<string | undefined>(initialPart);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>(initialPracticeMode ?? null);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const nextMode = params.get("mode");
      const nextLevel = params.get("level");
      const nextPractice = params.get("practice");
      setMode(
        nextMode === "drill" || nextMode === "papers" || nextMode === "review"
          ? nextMode
          : "mistakes",
      );
      setLevel(EXAM_CODES.includes(nextLevel as Exam) ? (nextLevel as Exam) : null);
      setSetId(params.get("setId") ?? undefined);
      setPart(params.get("part") ?? undefined);
      setPracticeMode(nextPractice === "similar" || nextPractice === "exact" ? nextPractice : null);
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = (
    nextMode: Mode,
    nextLevel = level,
    nextSetId?: string,
    nextPracticeMode: PracticeMode = null,
    nextPart?: string,
  ) => {
    setMode(nextMode);
    setLevel(nextLevel);
    setSetId(nextSetId);
    setPracticeMode(nextPracticeMode);
    setPart(nextPart);
    window.history.pushState(
      null,
      "",
      buildUrl(nextMode, nextLevel, nextSetId, nextPracticeMode, nextPart),
    );
  };

  const navigateToDrillSets = () => {
    navigate("drill", null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navigateToMistakesHome = () => {
    navigate("mistakes", null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const storedMistakes = useMemo(
    () => mistakeLog.filter((mistake) => !mistake.dismissed),
    [mistakeLog],
  );

  const visibleMistakes = useMemo(
    () => (level ? storedMistakes.filter((mistake) => mistake.exam === level) : storedMistakes),
    [level, storedMistakes],
  );

  const visiblePapers = useMemo(
    () => (level ? completedPapers.filter((paper) => paper.exam === level) : completedPapers),
    [completedPapers, level],
  );

  const activeMistakes = useMemo(
    () => visibleMistakes.filter((mistake) => !mistake.resolved),
    [visibleMistakes],
  );

  const resolvedMistakes = useMemo(
    () => visibleMistakes.filter((mistake) => mistake.resolved),
    [visibleMistakes],
  );

  const selectedDrill = drillSets.find((set) => set.id === setId);
  const selectedDrillItems = useMemo(() => {
    if (!selectedDrill) return [];
    const byRef = new Map(storedMistakes.map((mistake) => [refKey(mistake), mistake]));
    return selectedDrill.items
      .map((item) => byRef.get(refKey(item)))
      .filter((mistake): mistake is MistakeRow => Boolean(mistake));
  }, [selectedDrill, storedMistakes]);
  const unavailableCount = selectedDrill
    ? Math.max(0, selectedDrill.items.length - selectedDrillItems.length)
    : 0;
  const groupDrillItems = useMemo(
    () =>
      part
        ? visibleMistakes.filter((mistake) => mistake.part === part)
        : visibleMistakes,
    [part, visibleMistakes],
  );
  const dueQueue = useMemo(() => selectReviewQueue(visibleMistakes), [visibleMistakes]);

  if (mode === "drill" && selectedDrill && selectedDrillItems.length > 0) {
    if (practiceMode === "similar") {
      return (
        <SimilarMistakePracticeSession
          mistakes={selectedDrillItems}
          title={selectedDrill.name}
          description={t("similar.selectedDesc", { count: selectedDrillItems.length })}
          onOpenDrillSets={navigateToDrillSets}
          onOpenMistakes={navigateToMistakesHome}
        />
      );
    }

    if (practiceMode === "exact") {
      return (
        <>
          {unavailableCount > 0 ? (
            <Section maxWidth="2xl" spacing="sm">
              <Card shapeIndex={2} tone="sand" className="text-[#4A4A40]">
                {t("unavailable", { count: unavailableCount })}
              </Card>
            </Section>
          ) : null}
          <MistakePracticeSession
            mistakes={selectedDrillItems}
            drillTitle={selectedDrill.name}
            drillDescription={t("exact.selectedDesc", { count: selectedDrillItems.length })}
            itemKind="question"
            onOpenDrillSets={navigateToDrillSets}
            onOpenMistakes={navigateToMistakesHome}
          />
        </>
      );
    }

    return (
      <>
        <Section maxWidth="2xl" spacing="sm">
          <p className="eyebrow mb-3">{t("tab.drill")}</p>
          <h1 className="mb-3 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            {selectedDrill.name}
          </h1>
          <p className="lede">{t("drillChoice.lede")}</p>
          <HubTabs activeMode={mode} onChange={(nextMode) => navigate(nextMode, level)} />
          <LevelFilter activeLevel={level} onChange={(nextLevel) => navigate(mode, nextLevel, setId)} />
        </Section>
        {unavailableCount > 0 ? (
          <Section maxWidth="2xl" spacing="sm">
            <Card shapeIndex={2} tone="sand" className="text-[#4A4A40]">
              {t("unavailable", { count: unavailableCount })}
            </Card>
          </Section>
        ) : null}
        <Section maxWidth="xl" spacing="sm">
          <div className="grid gap-4 md:grid-cols-2">
            <Card shapeIndex={1} tone="sand" className="space-y-4">
              <p className="eyebrow">{t("drillChoice.similar.eyebrow")}</p>
              <h2 className="font-display text-3xl text-[#2C2C24]">{t("drillChoice.similar.heading")}</h2>
              <p className="text-sm text-[#4A4A40]">{t("drillChoice.similar.body")}</p>
              <Button type="button" onClick={() => navigate("drill", level, setId, "similar")}>
                {t("drillChoice.similar.cta")}
              </Button>
            </Card>
            <Card shapeIndex={3} className="space-y-4">
              <p className="eyebrow">{t("drillChoice.redo.eyebrow")}</p>
              <h2 className="font-display text-3xl text-[#2C2C24]">{t("drillChoice.redo.heading")}</h2>
              <p className="text-sm text-[#676256]">{t("drillChoice.redo.body")}</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("drill", level, setId, "exact")}
              >
                {t("drillChoice.redo.cta")}
              </Button>
            </Card>
          </div>
        </Section>
      </>
    );
  }

  if (mode === "drill" && practiceMode === "similar" && groupDrillItems.length > 0) {
    const groupTitle =
      level && part
        ? t("group.levelPart", { level, partName: partName(level, part) })
        : level
          ? t("group.level", { level })
          : t("group.selected");
    return (
      <SimilarMistakePracticeSession
        mistakes={groupDrillItems}
        title={groupTitle}
        description={t("similar.groupDesc", { count: groupDrillItems.length })}
        onOpenDrillSets={navigateToDrillSets}
        onOpenMistakes={navigateToMistakesHome}
      />
    );
  }

  if (mode === "drill" && practiceMode === "exact" && groupDrillItems.length > 0) {
    const groupTitle =
      level && part
        ? t("group.levelPart", { level, partName: partName(level, part) })
        : level
          ? t("group.level", { level })
          : t("group.selected");
    return (
      <MistakePracticeSession
        mistakes={groupDrillItems}
        drillTitle={groupTitle}
        drillDescription={t("library.practiceExactDesc", { count: groupDrillItems.length })}
        itemKind="question"
        onOpenDrillSets={navigateToDrillSets}
        onOpenMistakes={navigateToMistakesHome}
      />
    );
  }

  if (mode === "review" && dueQueue.length > 0) {
    if (practiceMode === "exact") {
      return (
        <MistakePracticeSession
          mistakes={dueQueue}
          drillTitle={t("review.title")}
          drillDescription={t("review.exactDesc", { count: dueQueue.length })}
          itemKind="question"
          onOpenDrillSets={navigateToDrillSets}
          onOpenMistakes={navigateToMistakesHome}
        />
      );
    }
    return (
      <SimilarMistakePracticeSession
        mistakes={dueQueue}
        title={t("review.title")}
        description={t("review.similarDesc", { count: dueQueue.length })}
        onOpenDrillSets={navigateToDrillSets}
        onOpenMistakes={navigateToMistakesHome}
      />
    );
  }

  return (
    <>
      {mode === "mistakes" ? <StartTour tours={["mistakes"]} /> : null}
      <Section maxWidth="2xl" spacing="sm" className="overflow-hidden">
        {/* Pixel-based top (not a negative value or %) so each blob's core sits
            below this section's top edge and its 64px blur feathers to ~zero
            exactly at that edge — a negative top lands the solid core on the
            clip line, which `overflow-hidden` cuts into a hard seam right
            under the nav. */}
        <BlobField
          blobs={[
            { shape: 2, color: "#8F5E35", size: 360, top: "64px", left: "60%", opacity: 0.18 },
            { shape: 4, color: "#5D7052", size: 280, top: "72px", left: "-100px", opacity: 0.14 },
          ]}
        />
        <p className="eyebrow mb-3">
          {mode === "papers"
            ? t("hero.eyebrow.papers")
            : mode === "drill"
              ? t("hero.eyebrow.drill")
              : t("hero.eyebrow.mistakes")}
        </p>
        <h1 className="mb-3 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
          {mode === "papers"
            ? t("hero.heading.papers")
            : mode === "drill"
              ? t("hero.heading.drill")
              : t("hero.heading.mistakes")}
        </h1>
        <p className="lede">{t("hero.lede")}</p>
        {/* Tour anchor on the tabs row (the "switch views" step), not the hero. */}
        <div data-tour="mist-triage">
          <HubTabs activeMode={mode} onChange={(nextMode) => navigate(nextMode, level)} />
        </div>
        <LevelFilter activeLevel={level} onChange={(nextLevel) => navigate(mode, nextLevel)} />
      </Section>

      {mode === "mistakes" ? (
        <>
          <Section maxWidth="2xl" spacing="sm">
            <Card
              shapeIndex={1}
              className="flex flex-wrap items-center justify-between gap-6 px-6 py-6 md:px-8 md:py-8"
              data-tour="mist-review"
            >
              <div>
                <p className="eyebrow mb-2">{t("review.eyebrow")}</p>
                <h2 className="font-display text-3xl text-[#2C2C24]">
                  {dueQueue.length > 0
                    ? t("review.dueHeading", { count: dueQueue.length })
                    : t("review.caughtUpHeading")}
                </h2>
                <p className="mt-2 text-[#676256]">
                  {dueQueue.length > 0 ? t("review.dueBody") : t("review.caughtUpBody")}
                </p>
              </div>
              {dueQueue.length > 0 ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    onClick={() => navigate("review", level, undefined, "similar")}
                  >
                    {t("review.cta")}
                  </Button>
                  <span aria-hidden className="h-5 w-px bg-[#DED8CF]" />
                  <button
                    type="button"
                    className="text-sm font-bold text-[#676256] underline underline-offset-2 hover:text-[#2C2C24] max-md:py-3 max-md:-my-3"
                    onClick={() => navigate("review", level, undefined, "exact")}
                  >
                    {t("review.exactLink")}
                  </button>
                </div>
              ) : null}
            </Card>
          </Section>


          <Section maxWidth="2xl" spacing="sm">
            <div className="grid gap-4 md:grid-cols-3">
              <Card shapeIndex={0} tone="sand" className="px-6 py-5">
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#4A4A40]">
                  {t("stats.stored")}
                </p>
                <p className="font-display text-4xl font-bold text-[#A85448]">
                  {visibleMistakes.length}
                </p>
                <p className="mt-2 text-sm text-[#4A4A40]">
                  {level ? t("stats.storedLevel", { level: level.replace(/_/g, " ") }) : t("stats.storedAll")}
                </p>
              </Card>
              <Card shapeIndex={2} className="px-6 py-5">
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#676256]">
                  {t("stats.active")}
                </p>
                <p className="font-display text-4xl font-bold text-[#2C2C24]">
                  {activeMistakes.length}
                </p>
                <p className="mt-2 text-sm text-[#676256]">{t("stats.activeNote")}</p>
              </Card>
              <Card shapeIndex={4} className="px-6 py-5">
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#676256]">
                  {t("stats.resolved")}
                </p>
                <p className="font-display text-4xl font-bold text-[#5D7052]">
                  {resolvedMistakes.length}
                </p>
                <p className="mt-2 text-sm text-[#676256]">{t("stats.resolvedNote")}</p>
              </Card>
            </div>
          </Section>

          <Section maxWidth="2xl" spacing="sm">
            <MistakeLibrary
              mistakes={visibleMistakes}
              drillSets={drillSets}
              onDrillPart={(exam, drillPart, drillPracticeMode) =>
                navigate("drill", exam, undefined, drillPracticeMode, drillPart)
              }
            />
          </Section>
        </>
      ) : null}

      {mode === "drill" ? (
        <Section maxWidth="2xl" spacing="sm">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-dashed border-[#DED8CF] pb-4">
            <div>
              <p className="eyebrow mb-2">{t("drillHome.eyebrow")}</p>
              <h2 className="font-display text-3xl text-[#2C2C24]">{t("drillHome.heading")}</h2>
              <p className="mt-2 text-[#676256]">{t("drillHome.note")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => navigate("mistakes", level)}>
                {t("drillHome.chooseMistakes")}
              </Button>
            </div>
          </div>

          {drillSets.length === 0 ? (
            <Card shapeIndex={1} className="py-16 text-center">
              <p className="eyebrow mb-3">{t("drillHome.empty.eyebrow")}</p>
              <h2 className="mb-3 font-display text-4xl text-[#2C2C24]">
                {t("drillHome.empty.heading")}
              </h2>
              <p className="mx-auto mb-6 max-w-md text-[#676256]">
                {t("drillHome.empty.body")}
              </p>
              <Button type="button" onClick={() => navigate("mistakes", level)}>
                {t("drillHome.empty.cta")}
              </Button>
            </Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {drillSets.map((set, index) => (
                <Card key={set.id} shapeIndex={index} lift className="flex flex-col gap-4">
                  <div>
                    <p className="eyebrow mb-2">{t("drillHome.customSet")}</p>
                    <h3 className="font-display text-2xl text-[#2C2C24]">{set.name}</h3>
                    <p className="mt-2 text-sm text-[#676256]">
                      {t("drillHome.itemCount", { count: set.itemCount, date: formatDate(set.updated_at) })}
                    </p>
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2">
                    <Button type="button" size="sm" onClick={() => navigate("drill", level, set.id, "similar")}>
                      {t("drillHome.practiceSimilar")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => navigate("drill", level, set.id, "exact")}
                    >
                      {t("drillHome.redoOriginals")}
                    </Button>
                    <DrillSetDeleteButton setId={set.id} name={set.name} />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Section>
      ) : null}

      {mode === "papers" ? (
        <Section maxWidth="2xl" spacing="sm">
          <Card shapeIndex={0} className="overflow-hidden p-0">
            {visiblePapers.length === 0 ? (
              <div className="p-10 text-center">
                <p className="mb-3 font-display text-2xl text-[#2C2C24]">
                  {t("papers.empty.heading")}
                </p>
                <p className="mx-auto mb-6 max-w-md text-[#676256]">
                  {t("papers.empty.body")}
                </p>
                <Link href="/practice">
                  <Button>{t("papers.empty.cta")}</Button>
                </Link>
              </div>
            ) : (
              <div className="no-scrollbar overflow-x-auto">
                <table className="paper-table max-md:min-w-[560px]">
                  <thead>
                    <tr>
                      <th className="pl-8">{t("papers.table.date")}</th>
                      <th>{t("papers.table.level")}</th>
                      <th>{t("papers.table.part")}</th>
                      <th>{t("papers.table.title")}</th>
                      <th>{t("papers.table.score")}</th>
                      <th className="pr-8">{t("papers.table.actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePapers.map((paper) => (
                      <tr key={paper.id} className="transition-colors hover:bg-[#183F73]/5">
                        <td className="pl-8 whitespace-nowrap">{formatDate(paper.created_at)}</td>
                        <td>
                          <span className="inline-flex rounded-full bg-[#E6DCCD] px-2.5 py-0.5 text-xs font-bold text-[#4A4A40]">
                            {paper.exam.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td>
                          <span className="font-semibold">{partLabel(paper.exam, paper.part)}</span>
                          <span className="block text-[#676256]">
                            {partName(paper.exam, paper.part)}
                          </span>
                        </td>
                        <td className="min-w-60 text-[#676256]">{paper.title}</td>
                        <td className="font-display font-bold">
                          {paper.score}
                          <span className="text-[#6E6A5B]"> / {paper.max_score}</span>
                          <span className="block text-xs font-sans text-[#676256]">
                            {scorePercent(paper.score, paper.max_score)}%
                          </span>
                        </td>
                        <td className="pr-8">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link href={attemptHref(paper)} className="inline-flex">
                              <Button variant="outline" size="sm" className="w-[150px]">
                                {isWritingPart(paper.part) ? t("papers.openFeedback") : t("papers.reviewPaper")}
                              </Button>
                            </Link>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="w-[130px] justify-start"
                              onClick={() => navigate("mistakes", paper.exam)}
                            >
                              {t("papers.viewMistakes")}
                            </Button>
                            <AttemptDeleteButton attemptId={paper.id} title={paper.title} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </Section>
      ) : null}
    </>
  );
}
