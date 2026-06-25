import type { MistakeRow } from "@/actions/history";

// The review queue. A mistake is "due for review today" when it is unresolved,
// not dismissed, drillable, AND has not already been reviewed today. The
// last condition is what makes the queue DRAIN: drilling a mistake sets
// similarPractice.lastPracticedAt (via updateSimilarPracticeLog), so a reviewed
// item drops out of today's queue. Ordering is oldest-missed-first so the
// backlog clears predictably. (This is an honest "review oldest first" queue,
// not interval-based spaced repetition — that is the deferred SM-2 fast-follow.)

const DEFAULT_DAILY_CAP = 12;

/** UTC calendar-day key, matching the diagnostics weekly bucketing. */
function dayKey(value: string | undefined, fallbackNow: Date): string {
  const d = value ? new Date(value) : fallbackNow;
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function reviewedToday(mistake: MistakeRow, now: Date): boolean {
  const last = mistake.similarPractice?.lastPracticedAt;
  if (!last) return false;
  return dayKey(last, now) === now.toISOString().slice(0, 10);
}

/** True when the mistake still needs review today. */
export function isDueForReview(mistake: MistakeRow, now: Date = new Date()): boolean {
  if (mistake.resolved) return false;
  if (mistake.dismissed) return false;
  if (mistake.drillable === false) return false;
  if (reviewedToday(mistake, now)) return false;
  return true;
}

function ageKey(mistake: MistakeRow): string {
  return mistake.lastMissedAt ?? mistake.created_at;
}

/**
 * Ordered, capped list of mistakes due for review today (oldest-missed-first).
 * Deduplicates by attempt+item so the same mistake never appears twice.
 */
export function selectReviewQueue(
  mistakes: MistakeRow[],
  opts: { cap?: number; now?: Date } = {},
): MistakeRow[] {
  const now = opts.now ?? new Date();
  const cap = opts.cap ?? DEFAULT_DAILY_CAP;
  const seen = new Set<string>();
  const due = mistakes.filter((m) => {
    if (!isDueForReview(m, now)) return false;
    const key = `${m.attemptId}::${m.itemKey}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  due.sort((a, b) => new Date(ageKey(a)).getTime() - new Date(ageKey(b)).getTime());
  return due.slice(0, cap);
}

const LOOSE_END_MIN_MISSED = 2;

/**
 * The single "one loose end" mistake for the dashboard home: the MOST RECENT
 * still-due mistake that passes a quality gate (missed at least twice), so the
 * card surfaces a real recurring weak spot, not a one-off fluke. Returns null
 * when nothing qualifies. Drilling it sets `similarPractice.lastPracticedAt`,
 * which makes `isDueForReview` false → the card drains for the rest of the day
 * with no extra suppression state (KTD2).
 */
export function selectLooseEnd(mistakes: MistakeRow[], now: Date = new Date()): MistakeRow | null {
  const seen = new Set<string>();
  const candidates = mistakes.filter((m) => {
    if (!isDueForReview(m, now)) return false;
    if ((m.timesMissed ?? 1) < LOOSE_END_MIN_MISSED) return false;
    const key = `${m.attemptId}::${m.itemKey}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // Most-recently-missed first (24h spaced-retrieval pull), unlike the oldest-first review queue.
  candidates.sort(
    (a, b) => new Date(ageKey(b)).getTime() - new Date(ageKey(a)).getTime(),
  );
  return candidates[0] ?? null;
}

/** Count of mistakes due for review today (uncapped) — used by the triage/focus. */
export function countDueForReview(mistakes: MistakeRow[], now: Date = new Date()): number {
  const seen = new Set<string>();
  let count = 0;
  for (const m of mistakes) {
    if (!isDueForReview(m, now)) continue;
    const key = `${m.attemptId}::${m.itemKey}`;
    if (seen.has(key)) continue;
    seen.add(key);
    count += 1;
  }
  return count;
}
