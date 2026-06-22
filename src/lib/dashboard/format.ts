import type { Exam } from "@/lib/exercises/types";
import { isWritingPart, writingExamSpec } from "@/lib/exercises/writing";
import { formatPartLabel } from "@/lib/exercises/itemDetails";

// Shared presentational helpers for the analytics sections (stat cards,
// recommended focus, completed-papers table). Lifted out of the Dashboard page
// so the components that moved to Diagnostics carry their formatting with them.
//
// The human-readable label helpers (activity, trend) return a translation
// DESCRIPTOR ({ key, values? }) rather than an English string, so the calling
// component resolves it through next-intl. This keeps the chrome localizable
// without giving these pure helpers a translator dependency.

export function attemptHref(row: { id: string; part: string }) {
  return isWritingPart(row.part)
    ? `/dashboard/writing/${row.id}`
    : `/dashboard/history/${row.id}`;
}

export function partLabel(row: { exam: Exam; part: string }) {
  if (isWritingPart(row.part)) return writingExamSpec(row.exam, row.part).selectorLabel;
  return formatPartLabel(row.part);
}

export interface LabelDescriptor {
  /** Key within the "dashboard.activity" / "dashboard.trend" namespace. */
  key: string;
  /** ICU interpolation values, if any. */
  values?: Record<string, string | number>;
}

export function activityLabel(dateString: string): LabelDescriptor {
  const then = new Date(dateString);
  const diffDays = Math.floor((Date.now() - then.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return { key: "today" };
  if (diffDays === 1) return { key: "yesterday" };
  if (diffDays < 7) return { key: "daysAgo", values: { count: diffDays } };
  return { key: "on", values: { date: then.toLocaleDateString() } };
}

export function trendLabel(trend: number): LabelDescriptor {
  if (trend > 0) return { key: "up", values: { value: trend } };
  if (trend < 0) return { key: "down", values: { value: trend } };
  return { key: "steady" };
}
