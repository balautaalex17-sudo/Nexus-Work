// Deterministic fit scoring for pool candidates — the tier-1 personalization
// core. PURE and IMPORT-FREE (structural types only) so the node probe
// (active/probe-poolfit.mjs) loads it directly via type-stripping.
//
// Every term contributes 0 when its signal is empty, so a brand-new learner
// degrades to difficulty-fit + freshness (cold start, plan idea I). No AI call
// ever happens here; explainability comes from the returned fragments, which
// are derived ONLY from the caller's own signal bundle (FAILURE F2.5).

export interface FitCandidate {
  id: string;
  title: string;
  topicNormalized: string;
  grammarFocus: string[];
  vocabLemmas: string[];
  difficulty: "support" | "standard" | "stretch" | null;
  createdAt: string;
}

export interface FitSignals {
  /** Free-form weak-area strings: mistake-pattern categories/labels + theory gaps. */
  weakGrammar: string[];
  /** Lemmas the learner is actively learning (word_knowledge, status=learning). */
  learningLemmas: string[];
  /** Interest topic strings (profile preference). */
  interestTopics: string[];
  /** Rolling accuracy for THIS part, 0..1, or null when unknown. */
  partAccuracy: number | null;
}

export const EMPTY_SIGNALS: FitSignals = {
  weakGrammar: [],
  learningLemmas: [],
  interestTopics: [],
  partAccuracy: null,
};

export interface WhyThisFragment {
  kind: "grammar" | "vocab" | "topic" | "difficulty";
  /** grammar: the matched focus tag; vocab: unused; topic: the topic; difficulty: the level. */
  value: string;
  /** vocab: how many learning words the exercise contains. */
  count?: number;
}

export interface RankedCandidate<T extends FitCandidate = FitCandidate> {
  candidate: T;
  score: number;
  why: WhyThisFragment[];
}

// Named weights — tuned for clear dominance ordering: a weak-area grammar hit
// outweighs topic interest; vocabulary overlap scales but saturates.
const W_GRAMMAR = 4;
const W_VOCAB = 1;
const VOCAB_CAP = 5;
const W_TOPIC = 2;
const W_DIFFICULTY = 2;
const DIFFICULTY_MISMATCH = -1;

function tokens(value: string): string[] {
  return (
    value
      .toLowerCase()
      .split(/[^a-záéíóúàâäçèêëîïôöùûüñ]+/i)
      .filter((t) => t.length >= 4)
      // Light plural-fold so the two taxonomies meet ("prepositions" from the
      // theory topics vs "preposition-choice" from the mistake classifier).
      .map((t) => (t.length > 4 && t.endsWith("s") ? t.slice(0, -1) : t))
  );
}

/** Two free-form grammar/topic strings "match" when they share a real token. */
function fuzzyMatch(a: string, b: string): boolean {
  const at = tokens(a);
  if (at.length === 0) return false;
  const bt = new Set(tokens(b));
  return at.some((t) => bt.has(t));
}

export function desiredDifficulty(
  partAccuracy: number | null,
): "support" | "standard" | "stretch" {
  if (partAccuracy === null) return "standard";
  if (partAccuracy < 0.5) return "support";
  if (partAccuracy > 0.85) return "stretch";
  return "standard";
}

export function scoreCandidate(
  candidate: FitCandidate,
  signals: FitSignals,
): { score: number; why: WhyThisFragment[] } {
  let score = 0;
  const why: WhyThisFragment[] = [];

  // Weak-area grammar match: strongest term.
  const grammarHits = candidate.grammarFocus.filter((focus) =>
    signals.weakGrammar.some((weak) => fuzzyMatch(focus, weak)),
  );
  if (grammarHits.length > 0) {
    score += W_GRAMMAR * Math.min(grammarHits.length, 2);
    why.push({ kind: "grammar", value: grammarHits[0] });
  }

  // Learning-vocabulary overlap: linear, saturating.
  if (signals.learningLemmas.length > 0 && candidate.vocabLemmas.length > 0) {
    const lemmaSet = new Set(candidate.vocabLemmas.map((l) => l.toLowerCase()));
    const overlap = signals.learningLemmas.filter((l) => lemmaSet.has(l.toLowerCase())).length;
    if (overlap > 0) {
      score += W_VOCAB * Math.min(overlap, VOCAB_CAP);
      why.push({ kind: "vocab", value: "", count: overlap });
    }
  }

  // Topic interest.
  const topicHit = signals.interestTopics.find((t) => fuzzyMatch(candidate.topicNormalized, t));
  if (topicHit) {
    score += W_TOPIC;
    why.push({ kind: "topic", value: candidate.topicNormalized });
  }

  // Difficulty fit: reward a match, mildly penalize a mismatch, ignore untagged.
  if (candidate.difficulty) {
    const desired = desiredDifficulty(signals.partAccuracy);
    if (candidate.difficulty === desired) {
      score += W_DIFFICULTY;
      if (desired !== "standard") {
        why.push({ kind: "difficulty", value: desired });
      }
    } else {
      score += DIFFICULTY_MISMATCH;
    }
  }

  return { score, why };
}

/**
 * Rank candidates best-first. Stable tie-break: older rows first (freshness of
 * the BANK — serve the row that has waited longest, spreading exposure).
 */
export function rankCandidates<T extends FitCandidate>(
  candidates: T[],
  signals: FitSignals,
): RankedCandidate<T>[] {
  return candidates
    .map((candidate) => {
      const { score, why } = scoreCandidate(candidate, signals);
      return { candidate, score, why };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.candidate.createdAt.localeCompare(b.candidate.createdAt) ||
        a.candidate.id.localeCompare(b.candidate.id),
    );
}
