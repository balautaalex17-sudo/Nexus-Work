// Merge graded-history weakness with the placement estimate. HISTORY WINS: a
// skill with graded attempts uses its real accuracy; placement (reading/UoE only)
// fills a measurable skill ONLY when it has no history yet. So an existing user is
// never regressed by a stale placement, and a fresh learner still gets a tailored
// plan. Shared by the committed-plan action (and previously the study-plan/triage
// actions). Pure — no auth, no DB.

import type { Diagnostics } from "@/lib/diagnostics/compute";
import type { PlacementResult } from "@/lib/placement/scoring";
import { diagnosticSkillLabels } from "@/lib/diagnostics/skills";
import type { WeakAreaInput } from "./planTypes";

export function mergeWeakAreas(
  diag: Diagnostics,
  placement: PlacementResult | null,
): WeakAreaInput[] {
  const fromHistory = diag.skills.filter((s) => s.hasData);
  const haveHistory = new Set(fromHistory.map((s) => s.skill));
  const areas: WeakAreaInput[] = fromHistory.map((s) => ({
    skill: s.skill,
    label: s.label,
    accuracyPct: s.accuracyPct,
    source: "history" as const,
  }));
  if (placement) {
    for (const ps of placement.perSkillReadiness) {
      if (haveHistory.has(ps.skill)) continue; // history wins
      areas.push({
        skill: ps.skill,
        label: diagnosticSkillLabels[ps.skill] ?? ps.skill,
        accuracyPct: ps.accuracyPct,
        source: "placement",
      });
    }
  }
  return areas;
}
