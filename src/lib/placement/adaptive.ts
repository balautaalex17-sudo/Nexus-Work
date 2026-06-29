import type { CefrLevel } from "@/lib/profile/types";
import type { PlacementItem } from "./bank";
import type { PlacementResult } from "./scoring";

// Deterministic adaptive placement engine (C1). NO mid-test AI — it walks a
// curated, single-answer-validated bank, stepping the level by running accuracy
// over the MEASURABLE skills (reading + use-of-English), and stops at a
// pass/fail boundary, a ceiling/floor, or a length cap. Pure + dependency-free
// (type-only imports) so it is node-probe-checkable (active/probe-adaptive.mjs)
// and the engine can take any bank. State is serializable → refresh-safe.

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const START_LEVEL: CefrLevel = "B1";
const QUESTIONS_PER_LEVEL = 2;
const MAX_QUESTIONS = 14;
const PASS_RATIO = 0.5;

export type MeasurableSkill = PlacementItem["skill"]; // "reading" | "use-of-english"

export interface AdaptiveAnswer {
  id: string;
  level: CefrLevel;
  skill: MeasurableSkill;
  correct: boolean;
}

export interface AdaptiveState {
  askedIds: string[];
  answers: AdaptiveAnswer[];
  levelIndex: number; // current target level (index into LEVELS)
  inLevelCount: number; // questions asked at the current level this visit
  inLevelCorrect: number; // correct of those
  finished: boolean;
}

export interface PlacementQuestion {
  id: string;
  level: CefrLevel;
  skill: MeasurableSkill;
  prompt: string;
  options: string[];
  number: number; // 1-based position in the run so far
  maxQuestions: number;
}

export function initAdaptiveState(): AdaptiveState {
  return {
    askedIds: [],
    answers: [],
    levelIndex: LEVELS.indexOf(START_LEVEL),
    inLevelCount: 0,
    inLevelCorrect: 0,
    finished: false,
  };
}

function asked(state: AdaptiveState): Set<string> {
  return new Set(state.askedIds);
}

/** Cumulative correct/total per level across the whole run. */
function levelTally(state: AdaptiveState): Map<CefrLevel, { correct: number; total: number }> {
  const map = new Map<CefrLevel, { correct: number; total: number }>();
  for (const a of state.answers) {
    const b = map.get(a.level) ?? { correct: 0, total: 0 };
    b.total += 1;
    if (a.correct) b.correct += 1;
    map.set(a.level, b);
  }
  return map;
}

function passedLevel(tally: Map<CefrLevel, { correct: number; total: number }>, level: CefrLevel): boolean {
  const b = tally.get(level);
  return Boolean(b && b.total > 0 && b.correct / b.total >= PASS_RATIO);
}

function failedLevel(tally: Map<CefrLevel, { correct: number; total: number }>, level: CefrLevel): boolean {
  const b = tally.get(level);
  return Boolean(b && b.total > 0 && b.correct / b.total < PASS_RATIO);
}

/**
 * Pick the next question at the current target level, balancing the two
 * measurable skills. Returns null when the level is exhausted or the run is done
 * — the caller then scores.
 */
export function pickNext(state: AdaptiveState, items: PlacementItem[]): PlacementQuestion | null {
  if (state.finished || state.askedIds.length >= MAX_QUESTIONS) return null;
  const seen = asked(state);
  const level = LEVELS[state.levelIndex];
  const atLevel = items.filter((it) => it.level === level && !seen.has(it.id));
  if (atLevel.length === 0) return null;

  // Balance skills within this level's visit: prefer the under-asked skill.
  const visitAnswers = state.answers.slice(state.answers.length - state.inLevelCount);
  const readingCount = visitAnswers.filter((a) => a.skill === "reading").length;
  const uoeCount = visitAnswers.filter((a) => a.skill === "use-of-english").length;
  const wantSkill: MeasurableSkill = readingCount <= uoeCount ? "reading" : "use-of-english";
  const preferred = atLevel.filter((it) => it.skill === wantSkill);
  const chosen = (preferred.length > 0 ? preferred : atLevel)[0];

  return {
    id: chosen.id,
    level: chosen.level,
    skill: chosen.skill,
    prompt: chosen.prompt,
    options: chosen.options,
    number: state.askedIds.length + 1,
    maxQuestions: MAX_QUESTIONS,
  };
}

/**
 * Record an answer and advance the adaptive walk. Returns the NEW state (pure).
 * Steps up on a passed level batch, down on a failed one, and finishes at a
 * pass/fail boundary, the ceiling/floor, or the question cap.
 */
export function recordAnswer(state: AdaptiveState, item: PlacementItem, choice: string): AdaptiveState {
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
  if (next.inLevelCount < QUESTIONS_PER_LEVEL) return next;

  // Evaluate this level's batch.
  const passed = next.inLevelCorrect / next.inLevelCount >= PASS_RATIO;
  const tally = levelTally(next);
  const level = LEVELS[next.levelIndex];

  if (passed) {
    // Bracketed: passed here but already failed the level above → done.
    if (next.levelIndex < LEVELS.length - 1 && failedLevel(tally, LEVELS[next.levelIndex + 1])) {
      next.finished = true;
      return next;
    }
    if (next.levelIndex >= LEVELS.length - 1) {
      next.finished = true; // ceiling
      return next;
    }
    next.levelIndex += 1;
  } else {
    // Bracketed: failed here but already passed the level below → done (estimate below).
    if (next.levelIndex > 0 && passedLevel(tally, LEVELS[next.levelIndex - 1])) {
      next.finished = true;
      return next;
    }
    if (next.levelIndex <= 0) {
      next.finished = true; // floor
      return next;
    }
    next.levelIndex -= 1;
  }
  next.inLevelCount = 0;
  next.inLevelCorrect = 0;
  // Avoid getting stuck if the new target level has no fresh items.
  void level;
  return next;
}

/** Score the completed (or exhausted) run into a PlacementResult. */
export function scoreAdaptive(state: AdaptiveState): PlacementResult {
  const tally = levelTally(state);
  const tested = LEVELS.filter((l) => tally.has(l));
  const breakdown = tested.map((level) => {
    const b = tally.get(level)!;
    return { level, correct: b.correct, total: b.total };
  });

  let passed: CefrLevel | null = null;
  for (const level of LEVELS) {
    if (passedLevel(tally, level)) passed = level;
  }
  const lowestTested = tested[0] ?? "A1";
  const level = passed ?? LEVELS[Math.max(0, LEVELS.indexOf(lowestTested) - 1)];

  // Honest per-skill readiness — ONLY for the measurable skills actually tested.
  const skills: MeasurableSkill[] = ["reading", "use-of-english"];
  const perSkillReadiness = skills
    .map((skill) => {
      const rows = state.answers.filter((a) => a.skill === skill);
      if (rows.length === 0) return null;
      const correct = rows.filter((a) => a.correct).length;
      return { skill, accuracyPct: Math.round((correct / rows.length) * 100) };
    })
    .filter((x): x is { skill: MeasurableSkill; accuracyPct: number } => x !== null);

  return {
    level,
    correctCount: state.answers.filter((a) => a.correct).length,
    total: state.answers.length,
    breakdown,
    perSkillReadiness,
  };
}
