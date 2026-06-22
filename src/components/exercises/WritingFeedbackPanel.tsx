"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { WritingFeedback } from "@/lib/exercises/aiWritingFeedback";

// Criterion identity (the JSONB feedback keys); labels + descriptions are
// translated from practice.writingFeedback.criteria at render.
const CRITERIA = [
  { key: "content" },
  { key: "communicativeAchievement" },
  { key: "organisation" },
  { key: "language" },
] as const;

type CriterionKey = (typeof CRITERIA)[number]["key"];

function bandTone(band: number) {
  if (band >= 4) return { fill: "bg-[#5D7052]", text: "text-[#5D7052]" };
  if (band >= 3) return { fill: "bg-[#C18C5D]", text: "text-[#9A6730]" };
  if (band >= 1) return { fill: "bg-[#A85448]/70", text: "text-[#A85448]" };
  return { fill: "bg-[#A85448]", text: "text-[#A85448]" };
}

function weakestCriterion(feedback: WritingFeedback): CriterionKey {
  return [...CRITERIA].sort((a, b) => feedback[a.key] - feedback[b.key])[0].key;
}

interface WritingFeedbackPanelProps {
  feedback: WritingFeedback;
}

export function WritingFeedbackPanel({ feedback }: WritingFeedbackPanelProps) {
  const t = useTranslations("practice.writingFeedback");
  const [openKey, setOpenKey] = useState<CriterionKey | null>(() => weakestCriterion(feedback));

  return (
    <div className="space-y-6">
      {!feedback.accepted ? (
        <div className="rounded-2xl border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-4 text-sm font-semibold text-[#A85448]">
          {t("markerUnavailable")}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {CRITERIA.map((criterion) => {
          const band = feedback[criterion.key];
          const tone = bandTone(band);
          const filled = Math.max(0, Math.min(5, band));
          return (
            <div
              key={criterion.key}
              className="rounded-[2rem] border border-[#DED8CF]/60 bg-white/70 p-5 shadow-soft"
            >
              <div className="flex items-baseline justify-between gap-3 mb-2">
                <h3 className="font-display text-xl text-[#2C2C24]">
                  {t(`criteria.${criterion.key}`)}
                </h3>
                <span className={`font-display text-3xl font-bold ${tone.text}`}>
                  {band}
                  <span className="text-base text-[#DED8CF]"> {t("outOfFive")}</span>
                </span>
              </div>
              <p className="text-xs text-[#78786C] mb-4">{t(`criteria.${criterion.key}Description`)}</p>
              <div className="flex h-3 gap-1.5">
                {Array.from({ length: 5 }, (_, i) => (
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
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#78786C]">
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
          <p className="text-sm text-[#78786C]">{t("detailedNotesHint")}</p>
        </div>
        {CRITERIA.map((criterion) => {
          const notes = feedback.notes[criterion.key];
          const isOpen = openKey === criterion.key;
          const tone = bandTone(feedback[criterion.key]);
          return (
            <details
              key={criterion.key}
              open={isOpen}
              onToggle={(event) =>
                setOpenKey(event.currentTarget.open ? criterion.key : null)
              }
              className="group rounded-[2rem] border border-[#DED8CF]/60 bg-white/70 px-5 py-4 shadow-soft"
            >
              <summary className="flex cursor-pointer items-center justify-between gap-3 list-none">
                <div className="flex items-center gap-3">
                  <span className={`h-2.5 w-2.5 rounded-full ${tone.fill}`} aria-hidden />
                  <span className="font-display text-lg text-[#2C2C24]">
                    {t(`criteria.${criterion.key}`)}
                  </span>
                  <span className="text-xs uppercase tracking-widest text-[#78786C] font-bold">
                    {t("noteCount", { count: notes.length })}
                  </span>
                </div>
                <span
                  className="text-[#5D7052] transition-transform duration-300 group-open:rotate-90"
                  aria-hidden
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </span>
              </summary>
              <div className="mt-4 grid gap-3">
                {notes.length === 0 ? (
                  <p className="rounded-2xl border border-[#DED8CF]/70 bg-[#FDFCF8] p-4 text-sm text-[#78786C]">
                    {t("noNotes")}
                  </p>
                ) : (
                  notes.map((note, index) => (
                    <article
                      key={`${criterion.key}-${index}`}
                      className="rounded-2xl border border-[#DED8CF]/70 bg-[#FDFCF8] p-4 text-sm leading-relaxed text-[#4A4A40]"
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${tone.fill}`}
                        >
                          {index + 1}
                        </span>
                        <span className="text-xs font-bold uppercase tracking-widest text-[#78786C]">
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
            <p className="text-sm text-[#78786C]">{t("sentenceRewritesHint")}</p>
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
                <p className="mt-2 text-xs text-[#78786C]">{rewrite.why}</p>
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
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-[#78786C]">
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
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-[#78786C]">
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
