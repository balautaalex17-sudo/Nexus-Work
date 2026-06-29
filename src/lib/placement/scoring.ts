import type { CefrLevel } from "@/lib/profile/types";
import type { DiagnosticSkillId } from "@/lib/diagnostics/skills";

// Placement result shape, shared by the adaptive engine (adaptive.ts), the
// placement actions, and the study plan (C2). Type-only imports → no runtime deps.

export interface LevelBreakdown {
  level: CefrLevel;
  correct: number;
  total: number;
}

export interface PerSkillReadiness {
  /** A DiagnosticSkillId — but placement only measures reading + use-of-English. */
  skill: DiagnosticSkillId;
  accuracyPct: number;
}

export interface PlacementResult {
  level: CefrLevel;
  correctCount: number;
  total: number;
  /** Correct/total per CEFR band tested (ascending). */
  breakdown: LevelBreakdown[];
  /**
   * HONEST per-skill readiness — only the MCQ-measurable skills (reading +
   * use-of-English). Writing/speaking/listening readiness comes from graded
   * history, never fabricated from MCQs (the honest-numbers rule).
   */
  perSkillReadiness: PerSkillReadiness[];
}
