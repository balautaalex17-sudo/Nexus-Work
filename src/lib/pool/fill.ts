// Background fill: generate ONE exercise into a cell via the SAME pipeline the
// live path uses (F3.3 — no shortcut generator), stamp fit metadata, insert
// through the admin client. Runs inside next/server `after()` post-response —
// it must NEVER throw (an unhandled rejection there just pollutes logs) and
// never affect the response that scheduled it.

import "server-only";

import { exerciseSchema, type Exam, type PartId } from "@/lib/exercises/types";
import type { WritingGenre } from "@/lib/exercises/writing";
import { generateExercise } from "@/lib/exercises/generate";
import { generateListening } from "@/lib/listening/generate";
import { generateSpeaking } from "@/lib/speaking/generate";
import { ensureIntegratedLectureVoice } from "@/lib/exercises/integratedVoice";
import { isListeningSlug, isSpeakingSlug } from "@/lib/exams/slugs";
import { cellContents, insertPoolRow, type PoolCell } from "@/lib/pool/store";
import { classifyPoolMetadata, extractVocabLemmas } from "@/lib/pool/metadata";
import { poolDepth, poolDisabled } from "@/lib/pool/config";

function normalizeTopic(topic: string): string {
  return topic.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Top up one (exam, part, genre) cell to POOL_DEPTH with a single new row.
 * Called from `after()` on every pool serve and every pool miss, so a busy
 * cell converges to depth without a cron (Hobby plan caps crons — documented).
 * Depth races just overshoot by one row (harmless).
 */
export async function fillCell(exam: Exam, part: PartId, genre?: WritingGenre | null): Promise<void> {
  try {
    if (poolDisabled()) return;
    const cell: PoolCell = { exam, part, genre: genre ?? null };

    // One read answers both "is the cell full?" and "what must a new row avoid?".
    // -1 = table missing or DB error: nothing to fill into, stay silent (F4.2).
    const { count, titles, topics } = await cellContents(cell);
    if (count < 0 || count >= poolDepth()) return;

    const generated = isListeningSlug(part)
      ? await generateListening(part, { exam, excludeTitles: titles, excludeTopics: topics })
      : isSpeakingSlug(part)
        ? await generateSpeaking(part, { exam, excludeTitles: titles, excludeTopics: topics })
        : await generateExercise({
            exam,
            part,
            excludeTitles: titles,
            excludeTopics: topics,
            genre: genre ?? undefined,
          });

    // Same acceptance gate as the live path: Zod parse + (for TOEFL integrated
    // writing) the lecture-voice bake the action layer normally applies.
    let exercise = exerciseSchema.parse(generated);
    exercise = await ensureIntegratedLectureVoice(exercise, exam);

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
  }
}
