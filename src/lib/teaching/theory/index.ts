import { THEORY_ENTRIES } from "./entries";
import { isSafeEntry, type CefrLevel, type TheoryEntry, type TheoryListItem, type TheoryTopicId } from "./types";

// The Theory registry. Client-safe (pure data + lookups). Any entry that fails
// validation (bad level/topic, no examples, OR contains an HTML tag) is dropped
// here so it can never reach a reader — defense-in-depth alongside the no-raw-HTML
// renderer and scripts/check-theory.mjs (the build-time gate).

export type { TheoryEntry, TheoryListItem, TheoryTopicId, CefrLevel };

// Safe, de-duplicated entries (first id wins).
const ENTRIES: TheoryEntry[] = (() => {
  const seen = new Set<string>();
  const out: TheoryEntry[] = [];
  for (const e of THEORY_ENTRIES) {
    if (!isSafeEntry(e) || seen.has(e.id)) continue;
    seen.add(e.id);
    out.push(e);
  }
  return out;
})();

const BY_ID = new Map(ENTRIES.map((e) => [e.id, e]));

export function allEntries(): TheoryEntry[] {
  return ENTRIES;
}

export function getEntry(id: string): TheoryEntry | null {
  return BY_ID.get(id) ?? null;
}

export function byLevel(level: CefrLevel): TheoryEntry[] {
  return ENTRIES.filter((e) => e.level === level);
}

export function byTopic(topic: TheoryTopicId): TheoryEntry[] {
  return ENTRIES.filter((e) => e.topic === topic);
}

/**
 * Trimmed list items (no markdown body) for the notebook list. Passed to the
 * Learn feed's in-page Theory tab so switching is instant without shipping every
 * entry's body to the client; the full body loads only on the entry route.
 */
export function theoryListItems(): TheoryListItem[] {
  return ENTRIES.map((e) => ({
    id: e.id,
    title: e.title,
    summary: e.summary,
    level: e.level,
    topic: e.topic,
  }));
}

/** Topic ids that actually have at least one entry (for the filter chips). */
export function availableTopics(): TheoryTopicId[] {
  const ids = new Set<TheoryTopicId>();
  for (const e of ENTRIES) ids.add(e.topic);
  return [...ids];
}

/** Case-insensitive search over title + summary + topic. */
export function searchEntries(query: string): TheoryEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return ENTRIES;
  return ENTRIES.filter(
    (e) =>
      e.title.toLowerCase().includes(q) ||
      e.summary.toLowerCase().includes(q) ||
      e.topic.toLowerCase().includes(q),
  );
}

/** Resolve an entry's `related` ids to real entries (drops dangling ids). */
export function relatedEntries(entry: TheoryEntry): TheoryEntry[] {
  return entry.related.map((id) => BY_ID.get(id)).filter((e): e is TheoryEntry => Boolean(e));
}
