"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import CheckmarkBadge02Icon from "@hugeicons/core-free-icons/CheckmarkBadge02Icon";
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon";
import Edit02Icon from "@hugeicons/core-free-icons/Edit02Icon";
import GitCompareArrowsIcon from "@hugeicons/core-free-icons/GitCompareArrowsIcon";
import LockIcon from "@hugeicons/core-free-icons/LockIcon";
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon";
import SquareUnlock01Icon from "@hugeicons/core-free-icons/SquareUnlock01Icon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import ViewIcon from "@hugeicons/core-free-icons/ViewIcon";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Section } from "@/components/ui/Section";
import type { ClassRow } from "@/lib/classroom/types";
import type { Exam, Exercise, PartId } from "@/lib/exercises/types";
import { partIdByType } from "@/lib/exercises/types";
import { describeExerciseItem, itemKeysForExercise } from "@/lib/exercises/itemDetails";
import { EXAM_REGISTRY } from "@/lib/exams/registry";
import {
  EXAM_FAMILIES,
  PART_CATALOG,
  catalogPartsForExam,
  type CatalogPart,
  type PartGroupKey,
} from "@/lib/exams/partCatalog";
import {
  estimatedDurationMinutes,
  questionCountForParts,
  questionEditCapabilities,
  questionRef,
  supportsIndependentQuestionRegeneration,
  type ExamDraftDifficulty,
  type ExamDraftFeedback,
  type ExamDraftFormat,
} from "@/lib/mock/examDrafts";
import {
  deleteCustomTestAction,
  generateCustomTestDraftAction,
  publishCustomTestDraftAction,
  regenerateCustomTestDraftAction,
  restoreCustomTestVersionAction,
  saveEditedDraftQuestionAction,
  updateCustomTestLocksAction,
  type SavedCustomTest,
} from "@/actions/customTests";
import { startCustomTestAction } from "@/actions/mock";

const GROUP_ORDER: PartGroupKey[] = ["useOfEnglish", "reading", "listening"];
const CATALOG_BY_ID: Record<string, CatalogPart> = Object.fromEntries(
  PART_CATALOG.map((part) => [part.id, part]),
);
const selectClass =
  "h-12 w-full rounded-full border border-[#DED8CF] bg-white/75 px-5 text-sm text-[#2C2C24] outline-none transition-all focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30";
const textareaClass =
  "w-full rounded-2xl border border-[#DED8CF] bg-white/75 px-4 py-3 text-sm text-[#2C2C24] outline-none transition-all placeholder:text-[#8A857B] focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30";

type FeedbackReason = ExamDraftFeedback["reasons"][number];
const FEEDBACK_REASONS: Array<{ id: FeedbackReason; key: string }> = [
  { id: "too_easy", key: "tooEasy" },
  { id: "too_difficult", key: "tooDifficult" },
  { id: "wrong_topics", key: "wrongTopics" },
  { id: "too_repetitive", key: "tooRepetitive" },
  { id: "poor_variety", key: "poorVariety" },
  { id: "too_short", key: "tooShort" },
  { id: "too_long", key: "tooLong" },
  { id: "unclear_questions", key: "unclear" },
  { id: "other", key: "other" },
];

interface EditState {
  part: PartId;
  itemKey: string;
  prompt: string;
  correctAnswer: string;
  choices: string[];
  promptEditable: boolean;
}

function answerForEditor(correctAnswer: string, choices: string[]) {
  if (!choices.length || choices.includes(correctAnswer)) return correctAnswer;
  const letter = correctAnswer.trim().match(/^([A-H])$/i)?.[1]?.toUpperCase();
  return letter
    ? choices.find((choice) => choice.trim().toUpperCase().startsWith(`${letter}.`)) ?? correctAnswer
    : correctAnswer;
}

function changedSections(current: SavedCustomTest, previous?: SavedCustomTest) {
  if (!current.draft || !previous?.draft) return [];
  const before = new Map(
    previous.draft.exercises.map((exercise) => [partIdByType[exercise.type], exercise]),
  );
  return current.draft.exercises
    .filter((exercise) => {
      const part = partIdByType[exercise.type];
      return JSON.stringify(exercise) !== JSON.stringify(before.get(part));
    })
    .map((exercise) => partIdByType[exercise.type]);
}

export function CustomTestBuilder({
  savedTests,
  classes,
}: {
  savedTests: SavedCustomTest[];
  classes: ClassRow[];
}) {
  const router = useRouter();
  const t = useTranslations("practice");
  const [tests, setTests] = useState(savedTests);
  const [active, setActive] = useState<SavedCustomTest | null>(null);
  const [exam, setExam] = useState<Exam>("FCE");
  const [selected, setSelected] = useState<Set<PartId>>(new Set(["part1"]));
  const [name, setName] = useState("");
  const [classId, setClassId] = useState("");
  const [topics, setTopics] = useState("");
  const [difficulty, setDifficulty] = useState<ExamDraftDifficulty>("standard");
  const [targetFormat, setTargetFormat] = useState<ExamDraftFormat>("exam_style");
  const [duration, setDuration] = useState(9);
  const [selectedParts, setSelectedParts] = useState<Set<PartId>>(new Set());
  const [selectedQuestions, setSelectedQuestions] = useState<Set<string>>(new Set());
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [regenerateWholeExam, setRegenerateWholeExam] = useState(false);
  const [feedbackReasons, setFeedbackReasons] = useState<Set<FeedbackReason>>(new Set());
  const [feedbackNote, setFeedbackNote] = useState("");
  const [edit, setEdit] = useState<EditState | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<"generate" | "regenerate" | "publish" | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => setTests(savedTests), [savedTests]);

  const buildableParts = useMemo(
    () =>
      catalogPartsForExam(exam).filter(
        (part) => part.group !== "speaking" && part.group !== "writing",
      ),
    [exam],
  );

  useEffect(() => {
    const first = buildableParts[0]?.id as PartId | undefined;
    setSelected(new Set(first ? [first] : []));
  }, [buildableParts]);

  const orderedSelected = useMemo(
    () => buildableParts.filter((part) => selected.has(part.id as PartId)).map((part) => part.id as PartId),
    [buildableParts, selected],
  );
  const recommendedDuration = estimatedDurationMinutes(exam, orderedSelected);
  const questionCount = questionCountForParts(orderedSelected);

  useEffect(() => setDuration(recommendedDuration), [recommendedDuration]);

  const groups = GROUP_ORDER.map((group) => ({
    group,
    parts: buildableParts.filter((part) => part.group === group),
  })).filter((group) => group.parts.length > 0);

  const draftTests = useMemo(
    () =>
      tests
        .filter((test): test is SavedCustomTest & { draft: NonNullable<SavedCustomTest["draft"]> } => Boolean(test.draft))
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    [tests],
  );
  const legacyTests = tests.filter((test) => !test.draft);
  const activeDraft = active?.draft;
  const previousVersion = activeDraft
    ? tests.find((test) => test.id === activeDraft.previousVersionId) ??
      tests
        .filter(
          (test) =>
            test.draft?.seriesId === activeDraft.seriesId &&
            (test.draft?.version ?? 0) < activeDraft.version,
        )
        .sort((left, right) => (right.draft?.version ?? 0) - (left.draft?.version ?? 0))[0]
    : undefined;
  const selectedCount = selectedParts.size + selectedQuestions.size;
  const activeClass = active?.draft?.settings.classId
    ? classes.find((classRow) => classRow.id === active.draft?.settings.classId)
    : undefined;

  const partView = (part: CatalogPart) => ({
    label: part.label,
    name: t(`partNames.${part.nameKey}`),
  });

  const addVersion = (test: SavedCustomTest) => {
    setTests((current) => [test, ...current.filter((entry) => entry.id !== test.id)]);
    setActive(test);
    setSelectedParts(new Set());
    setSelectedQuestions(new Set());
    setEdit(null);
    setShowCompare(false);
    router.refresh();
  };

  const toggleBuilderPart = (part: PartId) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(part)) next.delete(part);
      else next.add(part);
      return next;
    });
  };

  const generate = () => {
    if (!name.trim() || orderedSelected.length === 0) return;
    setError(null);
    setNotice(null);
    setPendingAction("generate");
    startTransition(async () => {
      try {
        const result = await generateCustomTestDraftAction({
          name: name.trim(),
          settings: {
            exam,
            classId: classId || undefined,
            topics: topics.split(",").map((topic) => topic.trim()).filter(Boolean),
            parts: orderedSelected,
            difficulty,
            durationMinutes: duration,
            questionTarget: questionCount,
            targetFormat,
          },
        });
        if ("error" in result) {
          setError(result.error);
          return;
        }
        addVersion(result.test);
      } finally {
        setPendingAction(null);
      }
    });
  };

  const launch = (test: SavedCustomTest) => {
    setError(null);
    startTransition(async () => {
      const result = await startCustomTestAction({ customTestId: test.id });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.push(`/mock/${result.sessionId}`);
    });
  };

  const remove = (test: SavedCustomTest) => {
    setError(null);
    startTransition(async () => {
      const result = await deleteCustomTestAction({ id: test.id });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setTests((current) => current.filter((entry) => entry.id !== test.id));
      if (active?.id === test.id) setActive(null);
      router.refresh();
    });
  };

  const openFeedback = (wholeExam: boolean) => {
    setRegenerateWholeExam(wholeExam);
    setFeedbackOpen(true);
    setError(null);
  };

  const regenerate = () => {
    if (!active?.draft) return;
    setError(null);
    setNotice(null);
    setPendingAction("regenerate");
    startTransition(async () => {
      try {
        const result = await regenerateCustomTestDraftAction({
          id: active.id,
          selectedParts: regenerateWholeExam ? [] : [...selectedParts],
          selectedQuestions: regenerateWholeExam ? [] : [...selectedQuestions],
          feedback: { reasons: [...feedbackReasons], note: feedbackNote },
        });
        if ("error" in result) {
          setError(result.error);
          return;
        }
        setFeedbackOpen(false);
        setFeedbackReasons(new Set());
        setFeedbackNote("");
        addVersion(result.test);
      } finally {
        setPendingAction(null);
      }
    });
  };

  const toggleLock = (part: PartId, itemKey: string) => {
    if (!active?.draft) return;
    const ref = questionRef(part, itemKey);
    const locks = new Set(active.draft.lockedQuestions);
    if (locks.has(ref)) locks.delete(ref);
    else locks.add(ref);
    const lockedQuestions = [...locks];
    const nextDraft = { ...active.draft, lockedQuestions };
    const nextActive = {
      ...active,
      draft: nextDraft,
      definition: { ...active.definition, draft: nextDraft },
    };
    setActive(nextActive);
    setTests((current) => current.map((test) => (test.id === active.id ? nextActive : test)));
    setError(null);
    startTransition(async () => {
      const result = await updateCustomTestLocksAction({ id: active.id, lockedQuestions });
      if ("error" in result) setError(result.error);
    });
  };

  const beginEdit = (exercise: Exercise, part: PartId, itemKey: string) => {
    const detail = describeExerciseItem(exercise, itemKey);
    if (!detail) return;
    const capabilities = questionEditCapabilities(exercise, itemKey);
    setEdit({
      part,
      itemKey,
      prompt: detail.prompt,
      correctAnswer: answerForEditor(detail.correctAnswer, capabilities.choices),
      choices: capabilities.choices,
      promptEditable: capabilities.promptEditable,
    });
  };

  const saveEdit = () => {
    if (!active?.draft || !edit) return;
    setError(null);
    startTransition(async () => {
      const result = await saveEditedDraftQuestionAction({
        id: active.id,
        part: edit.part,
        itemKey: edit.itemKey,
        prompt: edit.prompt,
        correctAnswer: edit.correctAnswer,
      });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      addVersion(result.test);
    });
  };

  const restore = (test: SavedCustomTest) => {
    setError(null);
    startTransition(async () => {
      const result = await restoreCustomTestVersionAction({ id: test.id });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      addVersion(result.test);
    });
  };

  const publish = () => {
    if (!active?.draft) return;
    setError(null);
    setNotice(null);
    setPendingAction("publish");
    startTransition(async () => {
      try {
        const result = await publishCustomTestDraftAction({
          id: active.id,
          classId: active.draft?.settings.classId,
        });
        if ("error" in result) {
          setError(result.error);
          return;
        }
        const publishedAt = new Date().toISOString();
        const nextDraft = { ...active.draft!, status: "published" as const, publishedAt };
        const nextActive = {
          ...active,
          draft: nextDraft,
          definition: { ...active.definition, draft: nextDraft },
        };
        setActive(nextActive);
        setTests((current) => current.map((test) => (test.id === active.id ? nextActive : test)));
        setNotice(t(result.assigned ? "builder.studio.assignedSuccess" : "builder.studio.publishedSuccess"));
        router.refresh();
      } finally {
        setPendingAction(null);
      }
    });
  };

  const toggleQuestionSelection = (ref: string) => {
    setSelectedQuestions((current) => {
      const next = new Set(current);
      if (next.has(ref)) next.delete(ref);
      else next.add(ref);
      return next;
    });
  };

  if (active?.draft) {
    const draft = active.draft;
    const changes = changedSections(active, previousVersion);
    return (
      <Section maxWidth="2xl" spacing="sm">
        <button
          type="button"
          onClick={() => setActive(null)}
          className="begin-button mb-6 min-h-11 !px-5 !py-2 !text-xs"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
          {t("builder.studio.back")}
        </button>

        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="eyebrow">{t("builder.studio.reviewTitle")}</span>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${draft.status === "published" ? "bg-[#5D7052]/12 text-[#486040]" : "bg-[#B98747]/15 text-[#8F5E35]"}`}>
                {t(`builder.studio.${draft.status}`)}
              </span>
              <span className="rounded-full border border-[#DED8CF] bg-white/70 px-3 py-1 text-xs font-bold text-[#676256]">
                {t("builder.studio.version", { version: draft.version })}
              </span>
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
              {active.name}
            </h1>
            <p className="mt-3 text-sm text-[#676256]">
              {EXAM_REGISTRY[draft.settings.exam].display.title} · {draft.settings.durationMinutes} min · {t("builder.studio.questionCount", { count: draft.settings.questionTarget })}
            </p>
          </div>
          <Button variant="outline" onClick={() => launch(active)} disabled={pending}>
            <HugeiconsIcon icon={ViewIcon} size={18} strokeWidth={2} aria-hidden />
            {t("builder.studio.preview")}
          </Button>
        </div>

        {error ? <div role="alert" className="mb-5 rounded-2xl border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-4 text-sm font-bold text-[#8A3F36]">{error}</div> : null}
        {notice ? <div role="status" className="mb-5 rounded-2xl border border-[#5D7052]/25 bg-[#5D7052]/10 px-5 py-4 text-sm font-bold text-[#486040]">{notice}</div> : null}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            {draft.exercises.map((exercise, sectionIndex) => {
              const part = partIdByType[exercise.type];
              const catalog = CATALOG_BY_ID[part];
              const keys = itemKeysForExercise(exercise);
              const sectionLocked = keys.some((key) => draft.lockedQuestions.includes(questionRef(part, key)));
              return (
                <Card key={part} shapeIndex={sectionIndex} className="!p-0 overflow-hidden">
                  <div className="flex flex-col gap-3 border-b border-[#DED8CF]/70 bg-[#F7F4ED]/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-[#8F5E35]">{catalog?.label ?? part}</p>
                      <h2 className="mt-1 font-display text-2xl text-[#2C2C24]">{catalog ? partView(catalog).name : exercise.title}</h2>
                      <p className="mt-1 text-sm text-[#676256]">{exercise.title}</p>
                    </div>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full px-3 text-sm font-bold text-[#5D7052] hover:bg-[#5D7052]/8">
                      <input
                        type="checkbox"
                        checked={selectedParts.has(part)}
                        onChange={() => setSelectedParts((current) => {
                          const next = new Set(current);
                          if (next.has(part)) next.delete(part); else next.add(part);
                          return next;
                        })}
                        className="h-5 w-5 accent-[#5D7052]"
                      />
                      {t("builder.studio.selectSection")}
                    </label>
                  </div>

                  {!supportsIndependentQuestionRegeneration(exercise) && sectionLocked ? (
                    <p className="border-b border-[#DED8CF]/60 bg-[#B98747]/8 px-5 py-3 text-xs leading-relaxed text-[#76522F]">
                      {t("builder.studio.sharedLockNote")}
                    </p>
                  ) : null}

                  <div className="divide-y divide-[#DED8CF]/60">
                    {keys.map((itemKey, questionIndex) => {
                      const detail = describeExerciseItem(exercise, itemKey);
                      if (!detail) return null;
                      const ref = questionRef(part, itemKey);
                      const locked = draft.lockedQuestions.includes(ref);
                      const editing = edit?.part === part && edit.itemKey === itemKey;
                      return (
                        <div key={itemKey} className={`px-5 py-5 transition-colors ${locked ? "bg-[#5D7052]/5" : "bg-white/45"}`}>
                          <div className="flex gap-3">
                            <label className="flex h-11 w-8 shrink-0 cursor-pointer items-center justify-center" aria-label={`${t("builder.studio.question")} ${questionIndex + 1}`}>
                              <input
                                type="checkbox"
                                checked={selectedQuestions.has(ref)}
                                onChange={() => toggleQuestionSelection(ref)}
                                disabled={locked}
                                className="h-5 w-5 accent-[#5D7052] disabled:opacity-40"
                              />
                            </label>
                            <div className="min-w-0 flex-1">
                              <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
                                <p className="text-xs font-bold uppercase tracking-widest text-[#8F5E35]">
                                  {t("builder.studio.question")} {questionIndex + 1}
                                </p>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => toggleLock(part, itemKey)}
                                    disabled={pending}
                                    className={`flex h-11 items-center gap-2 rounded-full px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] ${locked ? "bg-[#5D7052] text-white" : "text-[#5D7052] hover:bg-[#5D7052]/10"}`}
                                  >
                                    <HugeiconsIcon icon={locked ? LockIcon : SquareUnlock01Icon} size={16} strokeWidth={2} aria-hidden />
                                    {t(locked ? "builder.studio.unlock" : "builder.studio.lock")}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => beginEdit(exercise, part, itemKey)}
                                    disabled={pending || locked}
                                    className="flex h-11 items-center gap-2 rounded-full px-3 text-xs font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/10 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052]"
                                  >
                                    <HugeiconsIcon icon={Edit02Icon} size={16} strokeWidth={2} aria-hidden />
                                    {t("builder.studio.edit")}
                                  </button>
                                </div>
                              </div>

                              {editing && edit ? (
                                <div className="space-y-4 rounded-2xl border border-[#5D7052]/25 bg-[#FDFCF8] p-4">
                                  <label className="block">
                                    <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#676256]">{t("builder.studio.question")}</span>
                                    <textarea
                                      value={edit.prompt}
                                      onChange={(event) => setEdit({ ...edit, prompt: event.target.value })}
                                      disabled={!edit.promptEditable}
                                      rows={3}
                                      className={textareaClass}
                                    />
                                  </label>
                                  <label className="block">
                                    <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#676256]">{t("builder.studio.answer")}</span>
                                    {edit.choices.length ? (
                                      <select className={selectClass} value={edit.correctAnswer} onChange={(event) => setEdit({ ...edit, correctAnswer: event.target.value })}>
                                        {edit.choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
                                      </select>
                                    ) : (
                                      <Input value={edit.correctAnswer} onChange={(event) => setEdit({ ...edit, correctAnswer: event.target.value })} />
                                    )}
                                  </label>
                                  <div className="flex flex-wrap gap-2">
                                    <Button size="sm" onClick={saveEdit} disabled={pending || !edit.prompt.trim() || !edit.correctAnswer.trim()}>{t("builder.studio.saveEdit")}</Button>
                                    <Button size="sm" variant="ghost" onClick={() => setEdit(null)} disabled={pending}>{t("builder.studio.cancel")}</Button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <p className="whitespace-pre-wrap text-[15px] leading-7 text-[#2C2C24]">{detail.prompt}</p>
                                  {detail.choices?.length ? (
                                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                      {detail.choices.map((choice) => (
                                        <span key={choice} className={`rounded-xl border px-3 py-2 text-sm ${choice === detail.correctAnswer || choice.startsWith(`${detail.correctAnswer}.`) ? "border-[#5D7052]/30 bg-[#5D7052]/8 text-[#486040]" : "border-[#DED8CF] bg-white/60 text-[#676256]"}`}>{choice}</span>
                                      ))}
                                    </div>
                                  ) : null}
                                  <p className="mt-3 text-sm font-bold text-[#486040]">{t("builder.studio.answer")}: {detail.correctAnswer}</p>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
            <Card shapeIndex={2} tone="stone" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="eyebrow">{t("builder.studio.selected", { count: selectedCount })}</p>
                <HugeiconsIcon icon={Refresh01Icon} size={18} strokeWidth={2} className="text-[#8F5E35]" aria-hidden />
              </div>
              <Button className="w-full" onClick={() => openFeedback(false)} disabled={pending || selectedCount === 0}>{t("builder.studio.regenerateSelected")}</Button>
              <Button className="w-full" variant="outline" onClick={() => openFeedback(true)} disabled={pending}>{t("builder.studio.regenerateAll")}</Button>
            </Card>

            {feedbackOpen ? (
              <Card shapeIndex={4} className="space-y-4">
                <div>
                  <h3 className="font-display text-xl text-[#2C2C24]">{t("builder.studio.feedbackTitle")}</h3>
                  <p className="mt-1 text-sm leading-6 text-[#676256]">{t("builder.studio.feedbackHint")}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {FEEDBACK_REASONS.map((reason) => {
                    const on = feedbackReasons.has(reason.id);
                    return (
                      <button
                        key={reason.id}
                        type="button"
                        onClick={() => setFeedbackReasons((current) => {
                          const next = new Set(current);
                          if (next.has(reason.id)) next.delete(reason.id); else next.add(reason.id);
                          return next;
                        })}
                        className={`min-h-11 rounded-full border px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] ${on ? "border-[#5D7052] bg-[#5D7052] text-white" : "border-[#DED8CF] bg-white/70 text-[#676256] hover:border-[#5D7052]/50"}`}
                      >
                        {t(`builder.studio.${reason.key}`)}
                      </button>
                    );
                  })}
                </div>
                <textarea value={feedbackNote} onChange={(event) => setFeedbackNote(event.target.value)} rows={3} maxLength={500} placeholder={t("builder.studio.feedbackNote")} className={textareaClass} />
                <Button className="w-full" onClick={regenerate} disabled={pending}>
                  {pendingAction === "regenerate" ? t("builder.studio.regenerating") : t("builder.studio.applyRegeneration")}
                </Button>
                <Button className="w-full" variant="ghost" onClick={() => setFeedbackOpen(false)} disabled={pending}>{t("builder.studio.cancel")}</Button>
              </Card>
            ) : null}

            <Card shapeIndex={1} className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl text-[#2C2C24]">{t("builder.studio.validationTitle")}</h3>
                <span className="text-xs font-bold text-[#486040]">{draft.validation.filter((check) => check.passed).length}/{draft.validation.length}</span>
              </div>
              <div className="space-y-3">
                {draft.validation.map((check) => (
                  <div key={check.key} className="flex gap-3">
                    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${check.passed ? "bg-[#5D7052] text-white" : "bg-[#A85448] text-white"}`}>
                      <HugeiconsIcon icon={Tick01Icon} size={11} strokeWidth={2.5} aria-hidden />
                    </span>
                    <div>
                      <p className="text-sm font-bold leading-5 text-[#2C2C24]">{check.label}</p>
                      <p className="mt-1 text-xs leading-5 text-[#676256]">{check.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card shapeIndex={3} className="space-y-3">
              <button type="button" onClick={() => setShowCompare((current) => !current)} className="flex min-h-11 w-full items-center justify-between rounded-xl text-left text-sm font-bold text-[#5D7052] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052]">
                <span className="flex items-center gap-2"><HugeiconsIcon icon={GitCompareArrowsIcon} size={18} strokeWidth={2} aria-hidden />{t(showCompare ? "builder.studio.hideCompare" : "builder.studio.compare")}</span>
              </button>
              {showCompare ? (
                previousVersion?.draft ? (
                  <div className="space-y-3 border-t border-[#DED8CF] pt-3 text-sm">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-[#F7F4ED] p-3"><p className="text-xs font-bold uppercase tracking-wider text-[#676256]">{t("builder.studio.previous")}</p><p className="mt-1 font-bold">v{previousVersion.draft.version}</p></div>
                      <div className="rounded-xl bg-[#5D7052]/8 p-3"><p className="text-xs font-bold uppercase tracking-wider text-[#486040]">{t("builder.studio.current")}</p><p className="mt-1 font-bold">v{draft.version}</p></div>
                    </div>
                    <p className="leading-6 text-[#676256]">
                      {t("builder.studio.comparisonChanges", {
                        sections: changes.length
                          ? changes.map((part) => CATALOG_BY_ID[part]?.label ?? part).join(", ")
                          : t("builder.studio.metadataOnly"),
                      })}
                    </p>
                    <Button size="sm" variant="ghost" className="w-full" onClick={() => restore(previousVersion)} disabled={pending}>{t("builder.studio.restore")}</Button>
                  </div>
                ) : <p className="border-t border-[#DED8CF] pt-3 text-sm text-[#676256]">{t("builder.studio.noPrevious")}</p>
              ) : null}
              <Button size="sm" variant="ghost" className="w-full" onClick={() => restore(active)} disabled={pending}>{t("builder.studio.saveVersion")}</Button>
            </Card>

            <Button className="w-full" size="lg" onClick={publish} disabled={pending || draft.status === "published"}>
              <HugeiconsIcon icon={CheckmarkBadge02Icon} size={20} strokeWidth={2} aria-hidden />
              {pendingAction === "publish" ? t("builder.studio.publishing") : activeClass ? t("builder.studio.publishAssign", { className: activeClass.name }) : t("builder.studio.publish")}
            </Button>
          </aside>
        </div>
      </Section>
    );
  }

  return (
    <Section maxWidth="2xl" spacing="sm">
      <Link href="/practice" className="begin-button mb-6 min-h-11 !px-5 !py-2 !text-xs">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToPractice")}
      </Link>
      <div className="mb-9 max-w-3xl">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <p className="eyebrow">{t("builder.studio.eyebrow")}</p>
          <span className="rounded-full bg-[#5D7052]/10 px-3 py-1 text-xs font-bold text-[#486040]">{t("builder.studio.privateBadge")}</span>
        </div>
        <h1 className="font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">{t("builder.studio.heading")}</h1>
        <p className="lede mt-3">{t("builder.studio.lede")}</p>
      </div>

      {error ? <div role="alert" className="mb-5 rounded-2xl border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-4 text-sm font-bold text-[#8A3F36]">{error}</div> : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(300px,0.75fr)_minmax(0,1.25fr)]">
        <Card shapeIndex={1} tone="stone" className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <div>
            <h2 className="font-display text-2xl text-[#2C2C24]">{t("builder.studio.settingsTitle")}</h2>
            <p className="mt-1 text-sm leading-6 text-[#676256]">{t("builder.studio.settingsHint")}</p>
          </div>
          <label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#676256]">{t("builder.studio.nameLabel")}</span><Input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder={t("builder.namePlaceholder")} /></label>
          <label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#676256]">{t("builder.studio.classLabel")}</span><select className={selectClass} value={classId} onChange={(event) => setClassId(event.target.value)}><option value="">{t("builder.studio.noClass")}</option>{classes.map((classRow) => <option key={classRow.id} value={classRow.id}>{classRow.name}</option>)}</select></label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#676256]">{t("builder.levelLabel")}</span>
            <select className={selectClass} value={exam} onChange={(event) => setExam(event.target.value as Exam)}>
              {EXAM_FAMILIES.map((family) => (
                <optgroup key={family.labelKey} label={t(family.labelKey)}>
                  {family.exams.map((id) => (
                    <option key={id} value={id}>{EXAM_REGISTRY[id].display.title} · {EXAM_REGISTRY[id].display.subtitle}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#676256]">{t("builder.studio.topicsLabel")}</span><Input value={topics} onChange={(event) => setTopics(event.target.value)} maxLength={240} placeholder={t("builder.studio.topicsPlaceholder")} /></label>

          <fieldset><legend className="mb-2 text-xs font-bold uppercase tracking-wider text-[#676256]">{t("builder.studio.difficultyLabel")}</legend><div className="grid grid-cols-3 gap-2">{(["support", "standard", "stretch"] as ExamDraftDifficulty[]).map((value) => <button key={value} type="button" onClick={() => setDifficulty(value)} className={`min-h-11 rounded-full border px-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] ${difficulty === value ? "border-[#5D7052] bg-[#5D7052] text-white" : "border-[#DED8CF] bg-white/70 text-[#676256]"}`}>{t(`builder.studio.${value}`)}</button>)}</div></fieldset>
          <fieldset><legend className="mb-2 text-xs font-bold uppercase tracking-wider text-[#676256]">{t("builder.studio.formatLabel")}</legend><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{(["exam_style", "class_quiz"] as ExamDraftFormat[]).map((value) => <button key={value} type="button" onClick={() => setTargetFormat(value)} className={`min-h-11 rounded-full border px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] ${targetFormat === value ? "border-[#8F5E35] bg-[#8F5E35]/10 text-[#76522F]" : "border-[#DED8CF] bg-white/70 text-[#676256]"}`}>{t(value === "exam_style" ? "builder.studio.examStyle" : "builder.studio.classQuiz")}</button>)}</div></fieldset>
          <label className="block"><span className="mb-2 flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-wider text-[#676256]"><span>{t("builder.studio.durationLabel")}</span><span className="normal-case tracking-normal text-[#8F5E35]">{t("builder.studio.recommended", { minutes: recommendedDuration })}</span></span><Input type="number" min={5} max={240} value={duration} onChange={(event) => setDuration(Number(event.target.value))} /></label>
        </Card>

        <div>
          <h2 className="font-display text-2xl text-[#2C2C24]">{t("builder.studio.sectionsTitle")}</h2>
          <p className="mt-2 rounded-2xl border border-[#B98747]/20 bg-[#B98747]/8 px-4 py-3 text-sm leading-6 text-[#76522F]">{t("builder.studio.autoGradedNote")}</p>
          <div className="mt-6 space-y-6">
            {groups.map((group) => <div key={group.group}><p className="mb-3 font-display text-lg text-[#4A4A40]">{t(`groups.${group.group}`)}</p><div className="grid gap-3 sm:grid-cols-2">{group.parts.map((part) => { const view = partView(part); const isSelected = selected.has(part.id as PartId); return <button key={part.id} type="button" onClick={() => toggleBuilderPart(part.id as PartId)} className={`flex min-h-16 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] ${isSelected ? "border-[#5D7052] bg-[#5D7052]/7" : "border-[#DED8CF]/80 bg-white/60 hover:border-[#5D7052]/50"}`}><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${isSelected ? "border-[#5D7052] bg-[#5D7052]" : "border-[#CFC7BB]"}`}>{isSelected ? <HugeiconsIcon icon={Tick01Icon} size={12} strokeWidth={2.5} className="text-white" aria-hidden /> : null}</span><span><span className="block text-xs font-bold uppercase tracking-widest text-[#8F5E35]">{view.label}</span><span className="block text-sm text-[#2C2C24]">{view.name}</span></span></button>; })}</div></div>)}
          </div>
          <Card shapeIndex={5} className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-display text-xl text-[#2C2C24]">{t("builder.studio.summary", { sections: orderedSelected.length, questions: questionCount, minutes: duration })}</p><p className="mt-1 text-sm text-[#676256]">{EXAM_REGISTRY[exam].display.title} · {t(`builder.studio.${difficulty}`)}</p></div>
            <Button size="lg" onClick={generate} disabled={pending || !name.trim() || orderedSelected.length === 0 || duration < 5}>{pendingAction === "generate" ? t("builder.studio.generating") : t("builder.studio.generate")}</Button>
          </Card>
        </div>
      </div>

      <div className="mt-12">
        <h2 className="font-display text-2xl text-[#2C2C24]">{t("builder.studio.libraryTitle")}</h2>
        {draftTests.length === 0 ? <p className="mt-3 text-sm text-[#676256]">{t("builder.studio.libraryEmpty")}</p> : <div className="mt-4 grid gap-3 md:grid-cols-2">{draftTests.slice(0, 12).map((test) => <Card key={test.id} shapeIndex={test.draft.version} className="flex flex-wrap items-center justify-between gap-4"><div><div className="flex flex-wrap items-center gap-2"><p className="font-display text-xl text-[#2C2C24]">{test.name}</p><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${test.draft.status === "published" ? "bg-[#5D7052]/10 text-[#486040]" : "bg-[#B98747]/12 text-[#8F5E35]"}`}>{t(`builder.studio.${test.draft.status}`)}</span></div><p className="mt-1 text-sm text-[#676256]">{t("builder.studio.version", { version: test.draft.version })} · {EXAM_REGISTRY[test.draft.settings.exam].display.title} · {t("builder.studio.questionCount", { count: test.draft.settings.questionTarget })}</p></div><div className="flex items-center gap-1"><Button size="sm" variant="ghost" onClick={() => setActive(test)}>{t("builder.studio.openDraft")}</Button><button type="button" onClick={() => remove(test)} disabled={pending} className="flex h-11 w-11 items-center justify-center rounded-full text-[#A85448] transition-colors hover:bg-[#A85448]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A85448]" aria-label={t("builder.delete")}><HugeiconsIcon icon={Delete02Icon} size={17} strokeWidth={2} aria-hidden /></button></div></Card>)}</div>}
      </div>

      {legacyTests.length ? <div className="mt-10"><p className="eyebrow mb-4">{t("builder.savedTests")}</p><div className="space-y-3">{legacyTests.map((test) => <Card key={test.id} shapeIndex={1} className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-display text-xl text-[#2C2C24]">{test.name}</p><p className="mt-1 text-sm text-[#676256]">{EXAM_REGISTRY[test.definition.exam].display.title}</p></div><div className="flex gap-2"><Button size="sm" onClick={() => launch(test)} disabled={pending}>{t("builder.launch")}</Button><Button size="sm" variant="ghost" onClick={() => remove(test)} disabled={pending}>{t("builder.delete")}</Button></div></Card>)}</div></div> : null}
    </Section>
  );
}
