import { byTopic } from "./index";
import { THEORY_TOPIC_IDS, type CefrLevel, type TheoryTopicId } from "./types";

// Deterministic recast.topic -> theory entry id mapping (B3). Client-safe (pure
// lookups over the registry). Returns null on any miss so the deep-link is shown
// ONLY on a confident match — never a broken link. Mirrors the deterministic
// style of diagnosticSkillForPart (no free-text grepping).

function isTopicId(topic: string): topic is TheoryTopicId {
  return (THEORY_TOPIC_IDS as readonly string[]).includes(topic);
}

/**
 * Map a recast's grammar topic to the best matching theory entry id. Prefers an
 * entry at the learner's level when one exists for that topic, else the
 * lowest-level entry (the most foundational). Returns null when the topic is not
 * in the taxonomy or has no entry yet.
 */
export function matchTheoryEntry(topic: string | undefined | null, level?: CefrLevel): string | null {
  if (!topic || !isTopicId(topic)) return null;
  const candidates = byTopic(topic);
  if (candidates.length === 0) return null;
  if (level) {
    const atLevel = candidates.find((e) => e.level === level);
    if (atLevel) return atLevel.id;
  }
  const order = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const sorted = [...candidates].sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
  return sorted[0].id;
}
