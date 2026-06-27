// Whole UTC days from `a` to `b`. Kept import-free (no ./dates) so this pure
// module is node-probe checkable without a TS loader.
function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

// Pure re-engagement trigger selection (L5). Decides which single honest
// notification a learner is due, given their state + the current local hour.
// Capped, quiet-hours-aware, opt-in. The Cron dispatch route runs this.

export type PushTrigger = "streak-at-risk" | "reviews-due" | "win-back";

export interface PushInput {
  optedIn: boolean;
  hasSessionToday: boolean;
  streakCurrent: number;
  dueReviews: number;
  lastActiveDay: string | null;
  today: string;
  localHour: number; // 0-23 in the subscriber's timezone
  sentTodayCount: number;
  dailyCap: number;
  quietStart: number; // inclusive, e.g. 22
  quietEnd: number; // exclusive, e.g. 8
  eveningHour?: number; // streak-at-risk window start (default 18)
  lapseDays?: number; // win-back threshold in days (default 3)
}

/** True when `hour` is inside the quiet window (handles midnight wrap, e.g. 22..8). */
export function inQuietHours(hour: number, start: number, end: number): boolean {
  if (start === end) return false;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

/** The single due notification, priority streak-at-risk > reviews-due > win-back. */
export function selectPushTrigger(input: PushInput): PushTrigger | null {
  if (!input.optedIn) return null;
  if (input.sentTodayCount >= input.dailyCap) return null;
  if (inQuietHours(input.localHour, input.quietStart, input.quietEnd)) return null;
  if (input.hasSessionToday) return null; // they already showed up — nothing to nudge

  const evening = input.eveningHour ?? 18;
  const lapse = input.lapseDays ?? 3;

  if (input.streakCurrent > 0 && input.localHour >= evening) return "streak-at-risk";
  if (input.dueReviews > 0) return "reviews-due";
  if (input.lastActiveDay && daysBetween(input.lastActiveDay, input.today) >= lapse) return "win-back";
  return null;
}
