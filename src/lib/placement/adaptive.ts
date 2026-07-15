import type { Exam } from "@/lib/exercises/types";
import type { CefrLevel } from "@/lib/profile/types";
import type { PlacementItem } from "./bank";
import type { PlacementResult } from "./scoring";

// Deterministic adaptive placement engine. It walks a curated bank, balances
// reading with language use, and moves up or down after each six-question band.
// The saved seed changes retakes while making refreshes reproduce the same order.

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const START_LEVEL: CefrLevel = "B1";
export const PLACEMENT_STATE_VERSION = 2;
export const QUESTIONS_PER_LEVEL = 6;
export const MIN_QUESTIONS = 10;
export const MAX_QUESTIONS = 24;
const PASS_RATIO = 2 / 3;

export type MeasurableSkill = PlacementItem["skill"];

export interface AdaptiveAnswer {
  id: string;
  level: CefrLevel;
  skill: MeasurableSkill;
  correct: boolean;
}

export interface AdaptiveState {
  version: number;
  exam: Exam;
  seed: number;
  askedIds: string[];
  answers: AdaptiveAnswer[];
  levelIndex: number;
  inLevelCount: number;
  inLevelCorrect: number;
  finished: boolean;
}

export interface PlacementQuestion {
  id: string;
  level: CefrLevel;
  skill: MeasurableSkill;
  prompt: string;
  options: string[];
  number: number;
  minQuestions: number;
  maxQuestions: number;
}

export function initAdaptiveState(
  exam: Exam = "FCE",
  startLevel: CefrLevel = START_LEVEL,
  seed = 0,
): AdaptiveState {
  return {
    version: PLACEMENT_STATE_VERSION,
    exam,
    seed,
    askedIds: [],
    answers: [],
    levelIndex: Math.max(0, LEVELS.indexOf(startLevel)),
    inLevelCount: 0,
    inLevelCorrect: 0,
    finished: false,
  };
}

function asked(state: AdaptiveState): Set<string> {
  return new Set(state.askedIds);
}

function hash32(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededOrder<T>(rows: T[], key: (row: T) => string, seed: number): T[] {
  return rows
    .map((row, index) => ({ row, index, score: hash32(`${seed}:${key(row)}`) }))
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map(({ row }) => row);
}

function levelTally(state: AdaptiveState): Map<CefrLevel, { correct: number; total: number }> {
  const map = new Map<CefrLevel, { correct: number; total: number }>();
  for (const answer of state.answers) {
    const bucket = map.get(answer.level) ?? { correct: 0, total: 0 };
    bucket.total += 1;
    if (answer.correct) bucket.correct += 1;
    map.set(answer.level, bucket);
  }
  return map;
}

function passedLevel(tally: Map<CefrLevel, { correct: number; total: number }>, level: CefrLevel): boolean {
  const bucket = tally.get(level);
  return Boolean(bucket && bucket.total > 0 && bucket.correct / bucket.total >= PASS_RATIO);
}

function failedLevel(tally: Map<CefrLevel, { correct: number; total: number }>, level: CefrLevel): boolean {
  const bucket = tally.get(level);
  return Boolean(bucket && bucket.total > 0 && bucket.correct / bucket.total < PASS_RATIO);
}

export function pickNext(state: AdaptiveState, items: PlacementItem[]): PlacementQuestion | null {
  if (state.finished || state.askedIds.length >= MAX_QUESTIONS) return null;

  const level = LEVELS[state.levelIndex];
  const seen = asked(state);
  const atLevel = items.filter((item) => item.level === level && !seen.has(item.id));
  if (atLevel.length === 0) return null;

  const visitAnswers = state.answers.slice(state.answers.length - state.inLevelCount);
  const readingCount = visitAnswers.filter((answer) => answer.skill === "reading").length;
  const languageUseCount = visitAnswers.filter((answer) => answer.skill === "use-of-english").length;
  const wantedSkill: MeasurableSkill =
    readingCount === languageUseCount
      ? hash32(`${state.seed}:${level}:${state.inLevelCount}:skill`) % 2 === 0
        ? "reading"
        : "use-of-english"
      : readingCount < languageUseCount
        ? "reading"
        : "use-of-english";
  const preferred = atLevel.filter((item) => item.skill === wantedSkill);
  const chosen = seededOrder(preferred.length > 0 ? preferred : atLevel, (item) => item.id, state.seed)[0];

  return {
    id: chosen.id,
    level: chosen.level,
    skill: chosen.skill,
    prompt: chosen.prompt,
    options: seededOrder(chosen.options, (option) => `${chosen.id}:${option}`, state.seed),
    number: state.askedIds.length + 1,
    minQuestions: MIN_QUESTIONS,
    maxQuestions: MAX_QUESTIONS,
  };
}

export function recordAnswer(
  state: AdaptiveState,
  item: PlacementItem,
  choice: string,
  items: PlacementItem[],
): AdaptiveState {
  if (state.finished || state.askedIds.includes(item.id)) return state;

  const correct = choice.trim() === item.answer;
  const next: AdaptiveState = {
    ...state,
    askedIds: [...state.askedIds, item.id],
    answers: [...state.answers, { id: item.id, level: item.level, skill: item.skill, correct }],
    inLevelCount: state.inLevelCount + 1,
    inLevelCorrect: state.inLevelCorrect + (correct ? 1 : 0),
  };

  if (next.askedIds.length >= MAX_QUESTIONS) {
    next.finished = true;
    return next;
  }
  if (next.inLevelCount < QUESTIONS_PER_LEVEL) {
    const level = LEVELS[next.levelIndex];
    const hasFreshItemAtLevel = items.some(
      (candidate) => candidate.level === level && !next.askedIds.includes(candidate.id),
    );
    if (next.answers.length >= MIN_QUESTIONS && !hasFreshItemAtLevel) {
      next.finished = true;
    }
    return next;
  }

  const passed = next.inLevelCorrect / next.inLevelCount >= PASS_RATIO;
  const tally = levelTally(next);

  if (passed) {
    if (next.levelIndex < LEVELS.length - 1 && failedLevel(tally, LEVELS[next.levelIndex + 1])) {
      next.finished = true;
      return next;
    }
    if (next.levelIndex >= LEVELS.length - 1) {
      if (next.answers.length >= MIN_QUESTIONS) {
        next.finished = true;
        return next;
      }
      // Ask the four remaining top-band items before finalizing a first-batch C2.
      next.inLevelCount = 0;
      next.inLevelCorrect = 0;
      return next;
    }
    next.levelIndex += 1;
  } else {
    if (next.levelIndex > 0 && passedLevel(tally, LEVELS[next.levelIndex - 1])) {
      next.finished = true;
      return next;
    }
    if (next.levelIndex <= 0) {
      if (next.answers.length >= MIN_QUESTIONS) {
        next.finished = true;
        return next;
      }
      // Ask the four remaining bottom-band items before finalizing a first-batch A1.
      next.inLevelCount = 0;
      next.inLevelCorrect = 0;
      return next;
    }
    next.levelIndex -= 1;
  }

  next.inLevelCount = 0;
  next.inLevelCorrect = 0;
  return next;
}

export function scoreAdaptive(state: AdaptiveState): PlacementResult {
  const tally = levelTally(state);
  const tested = LEVELS.filter((level) => tally.has(level));
  const breakdown = tested.map((level) => {
    const bucket = tally.get(level)!;
    return { level, correct: bucket.correct, total: bucket.total };
  });

  let passed: CefrLevel | null = null;
  for (const level of LEVELS) {
    if (passedLevel(tally, level)) passed = level;
  }
  const lowestTested = tested[0] ?? "A1";
  const level = passed ?? LEVELS[Math.max(0, LEVELS.indexOf(lowestTested) - 1)];

  const skills: MeasurableSkill[] = ["reading", "use-of-english"];
  const perSkillReadiness = skills
    .map((skill) => {
      const rows = state.answers.filter((answer) => answer.skill === skill);
      if (rows.length === 0) return null;
      const correct = rows.filter((answer) => answer.correct).length;
      return { skill, accuracyPct: Math.round((correct / rows.length) * 100) };
    })
    .filter((row): row is { skill: MeasurableSkill; accuracyPct: number } => row !== null);

  return {
    level,
    correctCount: state.answers.filter((answer) => answer.correct).length,
    total: state.answers.length,
    breakdown,
    perSkillReadiness,
  };
}
