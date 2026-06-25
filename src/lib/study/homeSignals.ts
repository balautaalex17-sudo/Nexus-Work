// Pure home-screen signals derived from attempt history. No I/O — the server
// action feeds these raw rows; the dashboard renders the result. Kept pure so the
// gating logic (especially the honest pacing verdict) is node-probe checkable.

export interface DayCell {
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface WeekActivity {
  /** Monday → Sunday of the current UTC week. */
  days: DayCell[];
  activeCount: number;
}

function utcDayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Mon–Sun of the current UTC week (matching the reviewQueue/diagnostics UTC-day
 * convention), each day marked active if it has ≥1 attempt. Pure attendance, so
 * it is always honest — no streak, no flame.
 */
export function deriveWeekActivity(createdAts: string[], now: Date = new Date()): WeekActivity {
  const todayKey = utcDayKey(now);
  const dow = (now.getUTCDay() + 6) % 7; // 0 = Monday … 6 = Sunday
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - dow));

  const activeKeys = new Set<string>();
  for (const s of createdAts) {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) activeKeys.add(utcDayKey(d));
  }

  const days: DayCell[] = [];
  let activeCount = 0;
  for (let i = 0; i < 7; i += 1) {
    const day = new Date(monday.getTime() + i * 86_400_000);
    const key = utcDayKey(day);
    const active = activeKeys.has(key);
    if (active) activeCount += 1;
    days.push({ active, isToday: key === todayKey, isFuture: key > todayKey });
  }
  return { days, activeCount };
}

export type PacingVerdict = "gaining" | "holding" | null;

export interface PacingInput {
  hasExamDate: boolean;
  daysUntilExam: number | null;
  attemptsLast14: number;
  recentAccuracy: number | null;
  priorAccuracy: number | null;
}

/**
 * Honest directional verdict, gated (KTD3): only shown when there is a future
 * exam ≥14 days out, ≥3 attempts in the last 14 days, and two comparable
 * accuracy windows. A declining trend returns null (the caller shows days-only)
 * rather than a false-positive "holding" or an alarming "behind" — there is no
 * red verdict by design. Null at any gate means "show days-only".
 */
export function pacingVerdict(input: PacingInput): PacingVerdict {
  if (!input.hasExamDate) return null;
  if (input.daysUntilExam === null || input.daysUntilExam < 14) return null;
  if (input.attemptsLast14 < 3) return null;
  if (input.recentAccuracy === null || input.priorAccuracy === null) return null;
  const delta = input.recentAccuracy - input.priorAccuracy;
  if (delta >= 2) return "gaining";
  if (delta >= -2) return "holding";
  return null;
}
