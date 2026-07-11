// Background fill: generate ONE exercise into a cell via the SAME pipeline the
// live path uses (F3.3 — no shortcut generator), stamp fit metadata, insert
// through the admin client. Runs inside next/server `after()` post-response —
// it must NEVER throw (an unhandled rejection there just pollutes logs) and
// never affect the response that scheduled it. Listening-bearing rows also
// get their audio pre-baked into the Storage cache here (U6, prebake.ts) —
// this extends the after() job by the TTS synth time for those cells (bounded,
// fine on Vercel Fluid Compute), but a synth failure never blocks the insert,
// it just ships the row cold, degrading exactly like a first-serve miss does.

import "server-only";

import { exerciseSchema, type Exam, type Exercise, type PartId } from "@/lib/exercises/types";
import type { WritingGenre } from "@/lib/exercises/writing";
import { generateListening } from "@/lib/listening/generate";
import { generateSpeaking } from "@/lib/speaking/generate";
import { admitItem } from "@/lib/pool/admission";
import { prebakeExerciseMedia } from "@/lib/pool/prebake";
import { ensureIntegratedLectureVoice } from "@/lib/exercises/integratedVoice";
import { isListeningSlug, isSpeakingSlug } from "@/lib/exams/slugs";
import { acquireRefillLock, aggregateWeakTags, cellContents, insertPoolRow, releaseRefillLock, type PoolCell } from "@/lib/pool/store";
import { pickFocusTags } from "@/lib/pool/tagSteer";
import { classifyPoolMetadata, extractVocabLemmas } from "@/lib/pool/metadata";
import { poolDepth, poolDisabled, refillCellKey, refillDepthTarget } from "@/lib/pool/config";

function normalizeTopic(topic: string): string {
  return topic.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Top up one (exam, part, genre) cell to POOL_DEPTH with a single new row.
 * Called from `after()` on every pool serve and every pool miss, so a busy
 * cell converges to depth without a cron (Hobby plan caps crons — documented).
 * Depth races just overshoot by one row (harmless).
 */
export async function fillCell(
  exam: Exam,
  part: PartId,
  genre?: WritingGenre | null,
  opts?: { boost?: boolean },
): Promise<void> {
  let lockedKey: string | null = null;
  try {
    if (poolDisabled()) return;
    const cell: PoolCell = { exam, part, genre: genre ?? null };

    // One read answers both "is the cell full?" and "what must a new row avoid?".
    // -1 = table missing or DB error: nothing to fill into, stay silent (F4.2).
    const { count, titles, topics, grammarTags } = await cellContents(cell);
    if (count < 0 || count >= refillDepthTarget(poolDepth(), opts?.boost === true)) return;

    // One admission batch per cell at a time: k candidates + judge calls are
    // paid work, so concurrent after() fills must not double-spend. Not
    // acquired = another fill is already topping this cell up; skip silently.
    const key = refillCellKey(exam, part, genre ?? null);
    if (!(await acquireRefillLock(key))) return;
    lockedKey = key;

    let exercise: Exercise;
    if (isListeningSlug(part) || isSpeakingSlug(part)) {
      // Listening/speaking keep the raw generate path: the rubric judge was
      // calibrated on reading/UoE/writing only (ratchet scope).
      const generated = isListeningSlug(part)
        ? await generateListening(part, { exam, excludeTitles: titles, excludeTopics: topics })
        : await generateSpeaking(part, { exam, excludeTitles: titles, excludeTopics: topics });
      exercise = exerciseSchema.parse(generated);
    } else {
      // Text parts go through the admission gate: best-of-k, judged, admitted
      // only past the bar (plan KTD3). Null = nothing bank-grade this round.
      // Tag steer (U8/KTD1): bias this batch toward mistake-pattern tags the
      // cohort is weak on that the cell does not yet cover. Best-effort — an
      // empty signal degrades to an unsteered (still fully judged) generation.
      const weakTags = await aggregateWeakTags(exam, part);
      const focusTags = pickFocusTags(grammarTags, weakTags);
      const admitted = await admitItem({
        exam,
        part,
        genre: genre ?? undefined,
        exclude: { titles, topics },
        focusTags,
      });
      if (!admitted) return;
      exercise = admitted.exercise;
    }
    exercise = await ensureIntegratedLectureVoice(exercise, exam);

    // Warm the audio Storage cache now, at fill time, not at first serve — see
    // prebake.ts. Never throws; a synth failure just ships the row cold.
    await prebakeExerciseMedia(exercise);

    const classification = await classifyPoolMetadata(exercise, exam);

    await insertPoolRow({
      exam,
      part,
      genre: genre ?? null,
      exercise,
      title: exercise.title,
      topicNormalized: normalizeTopic(exercise.topic),
      grammarFocus: classification.grammarFocus,
      vocabLemmas: extractVocabLemmas(exercise),
      difficulty: classification.difficulty,
    });
  } catch (error) {
    // Background path: log once, never rethrow.
    console.error("[pool] fillCell failed", {
      exam,
      part,
      genre: genre ?? null,
      message: error instanceof Error ? error.message : String(error),
    });
  } finally {
    // Best-effort: a crashed holder is covered by the lock's expiry.
    if (lockedKey) await releaseRefillLock(lockedKey);
  }
}
