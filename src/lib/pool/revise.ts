// Item-bank critique-revise (Phase C, U7): ONE targeted-edit pass over a
// near-miss admission candidate. The offline gap-fill experiment
// (docs/plans/2026-07-08-001-feat-instant-item-bank-plan.md) proved a
// judge-notes-driven minimal edit reliably converts a single-defect near-miss
// (avg >= 75, <=1 flagged violation) into a bank-grade item, while a
// multi-violation paper is whack-a-mole — one repair even scored LOWER on
// re-judge. That eligibility gate (which candidates are worth revising) lives
// in the caller (admission.ts), not here; this module only performs the edit.
//
// The revised payload is run through the EXACT SAME pipeline gates a fresh
// generation passes (normalizeGeneratedPayload -> exerciseSchema.parse ->
// validatePartShape — see generateFromText.ts for the identical three-step
// pattern), so a revision that breaks shape/invariants is rejected exactly
// like a bad generation would be, never shipped half-fixed.

import "server-only";

import { chatJson } from "@/lib/gemini/client";
import { normalizeGeneratedPayload, validatePartShape } from "@/lib/exercises/generate";
import { exerciseSchema, type Exam, type Exercise, type PartId } from "@/lib/exercises/types";
import type { WritingGenre } from "@/lib/exercises/writing";

export interface ReviseCandidateInput {
  exercise: Exercise;
  notes: string;
  violations: Array<{ key: string; alsoValid: string[] }>;
}

/** Writing exercises carry a required `genre`; normalizeGeneratedPayload needs
 * it re-supplied (it re-derives `genre` from this param, not from the payload —
 * see generate.ts authoritativeGenre) or a revised writing item would silently
 * lose its original genre. Every other exercise type has no genre field. */
function extractGenre(exercise: Exercise): WritingGenre | undefined {
  if (exercise.type === "writing_part1" || exercise.type === "writing_part2") {
    return exercise.genre;
  }
  return undefined;
}

function buildRevisePrompt(candidate: ReviseCandidateInput): string {
  const violationLines =
    candidate.violations.length > 0
      ? candidate.violations
          .map((v) => `- ${v.key}: also just as correct — ${v.alsoValid.join(", ") || "(option not named)"}`)
          .join("\n")
      : "none";

  return (
    `You are revising ONE AI-generated exam exercise that an examiner flagged during quality review.\n\n` +
    `Exercise JSON:\n${JSON.stringify(candidate.exercise)}\n\n` +
    `Examiner's note: ${candidate.notes || "none"}\n\n` +
    `Single-answer violations (item key -> other option(s) that are just as correct in context):\n${violationLines}\n\n` +
    `Make the SMALLEST edit that fixes ONLY the flagged defects. Keep every unrelated field exactly as it is — ` +
    `do not rewrite, rephrase, or "improve" anything that was not flagged. Keep the exact same JSON shape and ` +
    `keys as the input. Return ONLY the corrected JSON object — no markdown fences, no commentary.`
  );
}

/**
 * Attempt ONE targeted revision of a judged candidate that fell just short of
 * the admission bar. Never throws — any failure (API error, malformed JSON, a
 * fix that fails the shape/invariant gates) returns null, and the caller
 * falls back to admitting nothing this round.
 */
export async function reviseCandidate(
  exam: Exam,
  part: PartId,
  candidate: ReviseCandidateInput,
): Promise<Exercise | null> {
  try {
    const prompt = buildRevisePrompt(candidate);
    // Model omitted deliberately: uses the app default (chatCompletion falls
    // back to process.env.OPENROUTER_MODEL ?? MODEL_NAME), same as the judge
    // and every other quality-gate call — not the fast generation model.
    const parsed = await chatJson<unknown>({
      prompt,
      temperature: 0.3,
      maxTokens: 6000,
      signal: AbortSignal.timeout(60000),
    });

    const genre = extractGenre(candidate.exercise);
    const revised = exerciseSchema.parse(normalizeGeneratedPayload(parsed, exam, part, genre));
    validatePartShape(revised);
    return revised;
  } catch (error) {
    console.warn("[pool] candidate revision failed, admitting nothing this round", {
      exam,
      part,
      message: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
