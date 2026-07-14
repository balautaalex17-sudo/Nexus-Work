"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import ChevronRightIcon from "@hugeicons/core-free-icons/ChevronRightIcon";
import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Exam } from "@/lib/exercises/types";
import type { WritingFeedback } from "@/lib/exercises/aiWritingFeedback";
import { writingRubricSpec } from "@/lib/exercises/writingRubric";

// Tone of a band relative to the rubric's ceiling (works for 0-5 and 0-9).
function bandTone(band: number, scaleMax: number) {
  const ratio = scaleMax > 0 ? band / scaleMax : 0;
  if (ratio >= 0.75) return { fill: "bg-[#5D7052]", text: "text-[#5D7052]" };
  if (ratio >= 0.55) return { fill: "bg-[#8F5E35]", text: "text-[#9A6730]" };
  if (ratio >= 0.2) return { fill: "bg-[#A85448]/70", text: "text-[#A85448]" };
  return { fill: "bg-[#A85448]", text: "text-[#A85448]" };
}

interface WritingFeedbackPanelProps {
  feedback: WritingFeedback;
  exam: Exam;
}

export function WritingFeedbackPanel({ feedback, exam }: WritingFeedbackPanelProps) {
  const t = useTranslations("practice.writingFeedback");
  const spec = writingRubricSpec(exam);
  const bandOf = (id: string) => feedback.bands[id] ?? 0;
  // Criterion labels/descriptions come from the rubric spec, falling back from any
  // matching i18n key — so non-English exams (DELE/DELF/Goethe) show their official
  // Spanish/French/German criterion names with no per-id i18n entries.
  const critLabel = (crit: { id: string; label: string }) =>
    t.has(`criteria.${crit.id}`) ? t(`criteria.${crit.id}`) : crit.label;
  const critDesc = (crit: { id: string; description: string }) =>
    t.has(`criteria.${crit.id}Description`) ? t(`criteria.${crit.id}Description`) : crit.description;
  const notesOf = (id: string) => feedback.notes[id] ?? [];

  const weakest = [...spec.criteria].sort((a, b) => bandOf(a.id) - bandOf(b.id))[0]?.id ?? null;
  const [openKey, setOpenKey] = useState<string | null>(weakest);

  return (
    <div className="space-y-6">
      {!feedback.accepted ? (
        <div className="rounded-2xl border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-4 text-sm font-semibold text-[#A85448]">
          {t("markerUnavailable")}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {spec.criteria.map((criterion) => {
          const band = bandOf(criterion.id);
          const tone = bandTone(band, spec.scaleMax);
          const filled = Math.max(0, Math.min(spec.scaleMax, Math.round(band)));
          return (
            <div
              key={criterion.id}
              className="rounded-[2rem] border border-[#DED8CF]/60 bg-white/70 p-5 shadow-soft"
            >
              <div className="flex items-baseline justify-between gap-3 mb-2">
                <h3 className="font-display text-xl text-[#2C2C24]">
                  {critLabel(criterion)}
                </h3>
                <span className={`font-display text-3xl font-bold ${tone.text}`}>
                  {band}
                  <span className="text-base text-[#6E6A5B]"> {t("outOf", { max: spec.scaleMax })}</span>
                </span>
              </div>
              <p className="text-xs text-[#676256] mb-4">{critDesc(criterion)}</p>
              <div className="flex h-3 gap-1.5">
                {Array.from({ length: spec.scaleMax }, (_, i) => (
                  <span
                    key={i}
                    className={`flex-1 rounded-full ${i < filled ? tone.fill : "bg-[#E6DCCD]"}`}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-5 rounded-[2rem] border border-[#DED8CF]/60 bg-[#FDFCF8] p-6 shadow-soft">
        <div>
          <p className="eyebrow mb-2">{t("overall")}</p>
          {feedback.summary ? (
            <p className="font-display text-xl leading-snug text-[#2C2C24]">{feedback.summary}</p>
          ) : null}
          {feedback.overall ? (
            <p
              className={`max-w-[60ch] text-[15px] leading-relaxed text-[#4A4A40] ${
                feedback.summary ? "mt-3" : ""
              }`}
            >
              {feedback.overall}
            </p>
          ) : null}
        </div>

        {feedback.priorities && feedback.priorities.length > 0 ? (
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#676256]">
              {t("focusNext")}
            </p>
            <ol className="space-y-2">
              {feedback.priorities.map((item, index) => (
                <li key={index} className="flex gap-3 text-sm leading-relaxed text-[#4A4A40]">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5D7052] text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>

      <div className="space-y-3">
        <div>
          <p className="eyebrow mb-2">{t("detailedNotes")}</p>
          <p className="text-sm text-[#676256]">{t("detailedNotesHint")}</p>
        </div>
        {spec.criteria.map((criterion) => {
          const notes = notesOf(criterion.id);
          const isOpen = openKey === criterion.id;
          const tone = bandTone(bandOf(criterion.id), spec.scaleMax);
          return (
            <details
              key={criterion.id}
              open={isOpen}
              onToggle={(event) =>
                setOpenKey(event.currentTarget.open ? criterion.id : null)
              }
              className="group rounded-[2rem] border border-[#DED8CF]/60 bg-white/70 px-5 py-4 shadow-soft"
            >
              <summary className="flex cursor-pointer items-center justify-between gap-3 list-none">
                <div className="flex items-center gap-3">
                  <span className={`h-2.5 w-2.5 rounded-full ${tone.fill}`} aria-hidden />
                  <span className="font-display text-lg text-[#2C2C24]">
                    {critLabel(criterion)}
                  </span>
                  <span className="text-xs uppercase tracking-widest text-[#676256] font-bold">
                    {t("noteCount", { count: notes.length })}
                  </span>
                </div>
                <span
                  className="text-[#5D7052] transition-transform duration-300 group-open:rotate-90"
                  aria-hidden
                >
                  <HugeiconsIcon icon={ChevronRightIcon} size={16} strokeWidth={2} />
                </span>
              </summary>
              <div className="mt-4 grid gap-3">
                {notes.length === 0 ? (
                  <p className="rounded-2xl border border-[#DED8CF]/70 bg-[#FDFCF8] p-4 text-sm text-[#676256]">
                    {t("noNotes")}
                  </p>
                ) : (
                  notes.map((note, index) => (
                    <article
                      key={`${criterion.id}-${index}`}
                      className="rounded-2xl border border-[#DED8CF]/70 bg-[#FDFCF8] p-4 text-sm leading-relaxed text-[#4A4A40]"
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${tone.fill}`}
                        >
                          {index + 1}
                        </span>
                        <span className="text-xs font-bold uppercase tracking-widest text-[#676256]">
                          {t("examinerNote")}
                        </span>
                      </div>
                      {/* note is AI marker feedback — rendered verbatim (R6). */}
                      <p>{note}</p>
                    </article>
                  ))
                )}
              </div>
            </details>
          );
        })}
      </div>

      {feedback.rewrites && feedback.rewrites.length > 0 ? (
        <div className="space-y-3">
          <div>
            <p className="eyebrow mb-2">{t("sentenceRewrites")}</p>
            <p className="text-sm text-[#676256]">{t("sentenceRewritesHint")}</p>
          </div>
          <div className="grid gap-3">
            {feedback.rewrites.map((rewrite, index) => (
              <article
                key={index}
                className="rounded-2xl border border-[#DED8CF]/70 bg-[#FDFCF8] p-4 text-sm leading-relaxed"
              >
                <p className="text-[#A85448] line-through decoration-[#A85448]/40">
                  {rewrite.original}
                </p>
                <p className="mt-2 font-semibold text-[#2C2C24]">{rewrite.improved}</p>
                <p className="mt-2 text-xs text-[#676256]">{rewrite.why}</p>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {feedback.modelParagraphs &&
      (feedback.modelParagraphs.opening || feedback.modelParagraphs.closing) ? (
        <div className="space-y-4 rounded-[2rem] border border-[#DED8CF]/60 bg-[#FDFCF8] p-6 shadow-soft">
          <p className="eyebrow">{t("modelParagraphs")}</p>
          {feedback.modelParagraphs.opening ? (
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-[#676256]">
                {t("opening")}
              </p>
              {/* Model paragraph text is AI output — rendered verbatim (R6). */}
              <p className="text-sm leading-relaxed text-[#4A4A40]">
                {feedback.modelParagraphs.opening}
              </p>
            </div>
          ) : null}
          {feedback.modelParagraphs.closing ? (
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-[#676256]">
                {t("closing")}
              </p>
              <p className="text-sm leading-relaxed text-[#4A4A40]">
                {feedback.modelParagraphs.closing}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
