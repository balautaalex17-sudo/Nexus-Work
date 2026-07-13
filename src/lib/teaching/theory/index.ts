import { THEORY_ENTRIES } from "./entries";
import { FR_THEORY_ENTRIES } from "./entries/fr";
import { ES_THEORY_ENTRIES } from "./entries/es";
import { DE_THEORY_ENTRIES } from "./entries/de";
import { isSafeEntry, type CefrLevel, type TheoryEntry, type TheoryListItem, type TheoryTopicId } from "./types";
import type { LearnLangCode } from "@/lib/teaching/language";

// The Theory registry. Client-safe (pure data + lookups). Any entry that fails
// validation (bad level/topic, no examples, OR contains an HTML tag) is dropped
// here so it can never reach a reader — defense-in-depth alongside the no-raw-HTML
// renderer and scripts/check-theory.mjs (the build-time gate).
//
// The registry holds every language's entries in one array; each entry carries a
// `language` (absent ⇒ "en"). The accessors filter by language (default "en") so a
// learner only ever browses the notebook for the language they study. Entry ids are
// globally unique (French ids are `fr-*`-namespaced, Spanish ids are `es-*`-namespaced,
// German ids are `de-*`-namespaced), so getEntry/[id] stay global.

export type { TheoryEntry, TheoryListItem, TheoryTopicId, CefrLevel };

const entryLang = (e: TheoryEntry): LearnLangCode => e.language ?? "en";

// Safe, de-duplicated entries (first id wins). English + French + Spanish + German
// in one array; each entry's `language` (absent ⇒ "en") gates who sees it via the
// accessors.
const ENTRIES: TheoryEntry[] = (() => {
  const seen = new Set<string>();
  const out: TheoryEntry[] = [];
  for (const e of [...THEORY_ENTRIES, ...FR_THEORY_ENTRIES, ...ES_THEORY_ENTRIES, ...DE_THEORY_ENTRIES]) {
    if (!isSafeEntry(e) || seen.has(e.id)) continue;
    seen.add(e.id);
    out.push(e);
  }
  return out;
})();

const BY_ID = new Map(ENTRIES.map((e) => [e.id, e]));

export function allEntries(lang: LearnLangCode = "en"): TheoryEntry[] {
  return ENTRIES.filter((e) => entryLang(e) === lang);
}

export function getEntry(id: string): TheoryEntry | null {
  return BY_ID.get(id) ?? null;
}

export function byLevel(level: CefrLevel, lang: LearnLangCode = "en"): TheoryEntry[] {
  return ENTRIES.filter((e) => e.level === level && entryLang(e) === lang);
}

export function byTopic(topic: TheoryTopicId, lang: LearnLangCode = "en"): TheoryEntry[] {
  return ENTRIES.filter((e) => e.topic === topic && entryLang(e) === lang);
}

/**
 * Trimmed list items (no markdown body) for the notebook list. Passed to the
 * Learn feed's in-page Theory tab so switching is instant without shipping every
 * entry's body to the client; the full body loads only on the entry route.
 */
export function theoryListItems(lang: LearnLangCode = "en"): TheoryListItem[] {
  return allEntries(lang).map((e) => ({
    id: e.id,
    title: e.title,
    summary: e.summary,
    level: e.level,
    topic: e.topic,
  }));
}

/** Topic ids that actually have at least one entry FOR THIS LANGUAGE (filter chips). */
export function availableTopics(lang: LearnLangCode = "en"): TheoryTopicId[] {
  const ids = new Set<TheoryTopicId>();
  for (const e of ENTRIES) if (entryLang(e) === lang) ids.add(e.topic);
  return [...ids];
}

/** Case-insensitive search over title + summary + topic, within one language. */
export function searchEntries(query: string, lang: LearnLangCode = "en"): TheoryEntry[] {
  const pool = allEntries(lang);
  const q = query.trim().toLowerCase();
  if (!q) return pool;
  return pool.filter(
    (e) =>
      e.title.toLowerCase().includes(q) ||
      e.summary.toLowerCase().includes(q) ||
      e.topic.toLowerCase().includes(q),
  );
}

/** Resolve an entry's `related` ids to real entries (same language, drops dangling ids). */
export function relatedEntries(entry: TheoryEntry): TheoryEntry[] {
  const lang = entryLang(entry);
  return entry.related
    .map((id) => BY_ID.get(id))
    .filter((e): e is TheoryEntry => Boolean(e) && entryLang(e as TheoryEntry) === lang);
}
