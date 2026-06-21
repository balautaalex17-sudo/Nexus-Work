import type { Exam } from "@/lib/exercises/types";
import { isWritingPart, writingExamSpec } from "@/lib/exercises/writing";
import { formatPartLabel } from "@/lib/exercises/itemDetails";

// Shared presentational helpers for the analytics sections (stat cards,
// recommended focus, completed-papers table). Lifted out of the Dashboard page
// so the components that moved to Diagnostics carry their formatting with them.

export function attemptHref(row: { id: string; part: string }) {
  return isWritingPart(row.part)
    ? `/dashboard/writing/${row.id}`
    : `/dashboard/history/${row.id}`;
}

export function partLabel(row: { exam: Exam; part: string }) {
  if (isWritingPart(row.part)) return writingExamSpec(row.exam, row.part).selectorLabel;
  return formatPartLabel(row.part);
}

export function activityLabel(dateString: string) {
  const then = new Date(dateString);
  const diffDays = Math.floor((Date.now() - then.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return then.toLocaleDateString();
}

export function trendLabel(trend: number) {
  if (trend > 0) return `+${trend}% from previous set`;
  if (trend < 0) return `${trend}% from previous set`;
  return "steady across recent sets";
}
