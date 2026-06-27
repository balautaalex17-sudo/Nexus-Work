// Spaced-repetition scheduling (Phase D / U7). Pure + import-free so it is
// node-probe checkable against the real shipping code (the repo's established
// pattern — see homeSignals.ts). SM-2-lite: a correct grade pushes the next due
// date out by an ease-scaled interval; a lapse resets reps and shortens the ease.
// UTC-day convention, matching the rest of the engagement logic.

export interface SrsState {
  reps: number; // consecutive successful reviews
  ease: number; // ease factor, >= 1.3
  intervalDays: number; // current interval
  due: string; // ISO date the item is next due
  lapses: number; // times forgotten
}

const MIN_EASE = 1.3;
const GRADUATE_REPS = 3; // reps needed to count as "known"
const GRADUATE_INTERVAL = 21; // ...and an interval this long (days)

function addDays(now: Date, days: number): string {
  const d = new Date(now.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

function startOfUtcDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** A fresh item: due today, never reviewed. */
export function initialSrs(now: Date): SrsState {
  return { reps: 0, ease: 2.5, intervalDays: 0, due: addDays(now, 0), lapses: 0 };
}

/**
 * Schedule the next review from a grade in 0..5 (0-2 = forgot, 3-5 = recalled).
 * Returns a NEW state (pure). A lapse resets reps to 0 and shortens ease; a recall
 * grows the interval by the ease factor (1 day, then 6, then interval*ease).
 */
export function schedule(state: SrsState, grade: number, now: Date): SrsState {
  const g = Math.max(0, Math.min(5, Math.round(grade)));

  if (g < 3) {
    return {
      reps: 0,
      ease: Math.max(MIN_EASE, state.ease - 0.2),
      intervalDays: 1,
      due: addDays(now, 1),
      lapses: state.lapses + 1,
    };
  }

  const ease = Math.max(MIN_EASE, state.ease + (0.1 - (5 - g) * (0.08 + (5 - g) * 0.02)));
  const reps = state.reps + 1;
  const intervalDays =
    reps === 1 ? 1 : reps === 2 ? 6 : Math.max(1, Math.round(state.intervalDays * ease));
  return { reps, ease, intervalDays, due: addDays(now, intervalDays), lapses: state.lapses };
}

/** Whether the item is due for review on/before `now` (by UTC day). */
export function isDue(state: SrsState, now: Date): boolean {
  return startOfUtcDay(new Date(state.due)) <= startOfUtcDay(now);
}

/** Whether an item has been recalled enough to count as passively known. */
export function isGraduated(state: SrsState): boolean {
  return state.reps >= GRADUATE_REPS && state.intervalDays >= GRADUATE_INTERVAL;
}
