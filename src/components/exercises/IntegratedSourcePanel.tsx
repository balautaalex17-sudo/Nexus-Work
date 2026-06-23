"use client";

import { useTranslations } from "next-intl";
import type { z } from "zod";
import type { writingPart1Zod } from "@/lib/exercises/types";
import {
  useListeningAudio,
  segmentLineKeys,
  SequencePlayer,
  AudioStatusNotice,
} from "@/components/exercises/listeningAudio";

type WritingPart1 = z.infer<typeof writingPart1Zod>;

/**
 * The TOEFL integrated task's source bundle: the reading passage (always shown)
 * plus the lecture, synthesized through the listening audio pipeline and played
 * with the shared SequencePlayer. The lecture transcript stays hidden unless
 * synthesis fails (the documented graceful-degradation rule for listening audio).
 * Reuses `useListeningAudio` — the warm action accepts writing_part1 carrying an
 * integratedSource, and `listeningSegments` exposes the "lecture" segment.
 */
export function IntegratedSourcePanel({ exercise }: { exercise: WritingPart1 }) {
  const t = useTranslations("practice.writing");
  const { urls, status } = useListeningAudio(exercise);
  const src = exercise.integratedSource;
  if (!src) return null;

  const lineKeys = segmentLineKeys("lecture", src.lectureLines);

  return (
    <div className="space-y-6">
      <section>
        <p className="eyebrow mb-3">{t("readingPassage")}</p>
        <article
          className="passage-text rounded-[1.5rem] border border-[#DED8CF]/60 bg-[#FDFCF8] p-5"
          style={{ fontSize: "1.02rem", lineHeight: 1.85, whiteSpace: "pre-wrap" }}
        >
          {src.passage}
        </article>
      </section>

      <section className="border-t border-dashed border-[#DED8CF] pt-6">
        <p className="eyebrow mb-3">{t("lecture")}</p>
        <AudioStatusNotice status={status} />
        {status === "failed" ? (
          <>
            <p className="mb-3 text-xs text-[#A85448]">{t("lectureFailed")}</p>
            <article
              className="passage-text rounded-[1.5rem] border border-[#DED8CF]/60 bg-[#FDFCF8] p-5"
              style={{ whiteSpace: "pre-wrap" }}
            >
              {src.lectureLines.map((line) => line.text).join(" ")}
            </article>
          </>
        ) : urls ? (
          <SequencePlayer lineKeys={lineKeys} urls={urls} />
        ) : null}
      </section>
    </div>
  );
}
