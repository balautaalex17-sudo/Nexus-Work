"use client";

import { useTranslations } from "next-intl";
import type { Exercise, IntegratedSource } from "@/lib/exercises/types";
import {
  useListeningAudio,
  segmentLineKeys,
  SequencePlayer,
  AudioStatusNotice,
} from "@/components/exercises/listeningAudio";
import { segmentAudioState, segmentShowsPlayer } from "@/lib/listening/audioKeys";

/**
 * The TOEFL integrated task's source bundle: the reading passage (always shown)
 * plus the lecture, synthesized through the listening audio pipeline and played
 * with the shared SequencePlayer. The lecture transcript stays hidden unless
 * synthesis fails (the documented graceful-degradation rule for listening audio).
 * Reuses `useListeningAudio` — the warm action accepts the integrated writing
 * task (writing_part1 + integratedSource) AND the integrated speaking task
 * (toefl_speaking_integrated), and `listeningSegments` exposes the "lecture"
 * segment for both. `source` is passed separately so this serves both exercise
 * types without a union-narrowing dance.
 */
export function IntegratedSourcePanel({
  exercise,
  source,
}: {
  exercise: Exercise;
  source: IntegratedSource;
}) {
  const t = useTranslations("practice.writing");
  const { urls, status, failedKeys, retry: retryAudio } = useListeningAudio(exercise);
  const src = source;

  const lineKeys = segmentLineKeys("lecture", src.lectureLines);
  const segState = segmentAudioState(urls, failedKeys, lineKeys);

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
        <AudioStatusNotice status={status} onRetry={retryAudio} />
        {/* Independent conditionals (same as the other listening components):
            a failed TAIL keeps the loaded-prefix player mounted with the
            transcript alongside; only a fully-unplayable lecture drops to
            transcript-only. */}
        {segmentShowsPlayer(urls, segState, lineKeys) ? (
          <SequencePlayer lineKeys={lineKeys} urls={urls!} warming={segState === "playable"} />
        ) : null}
        {status === "failed" || segState === "failed" ? (
          <>
            <p className="mb-3 mt-3 text-xs text-[#A85448]">{t("lectureFailed")}</p>
            <article
              className="passage-text rounded-[1.5rem] border border-[#DED8CF]/60 bg-[#FDFCF8] p-5"
              style={{ whiteSpace: "pre-wrap" }}
            >
              {src.lectureLines.map((line) => line.text).join(" ")}
            </article>
          </>
        ) : null}
      </section>
    </div>
  );
}
