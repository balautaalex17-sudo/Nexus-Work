import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ExplanationStatus = "correct" | "incorrect";

interface ExplanationCardProps {
  /** Localized "Q{n}" template already resolved, e.g. "Q3". */
  qLabel: string;
  status: ExplanationStatus;
  /** Localized status word, e.g. "Correct" / "Incorrect". */
  statusLabel: string;
  /** Localized "Why" eyebrow label. */
  whyLabel: string;
  /** The AI-generated explanation body. Rendered verbatim. */
  explanation: string;
  /** Localized label for the correct-answer row, e.g. "Answer:". */
  answerLabel?: string;
  /** The correct answer, shown on the green row. */
  correctAnswer?: string;
  /** Localized label for the learner's-answer row, e.g. "You wrote:". */
  yourLabel?: string;
  /**
   * The learner's raw answer (already localized to a blank placeholder by the
   * caller when empty). Rendered on the clay row only when status is
   * "incorrect" and this is non-empty.
   */
  yourAnswer?: string;
  className?: string;
  children?: ReactNode;
}

/** One answer row of the comparison: a soft-tinted panel with a circle-badge
 * glyph, a fixed-width muted label column, and the answer at full strength. */
function AnswerRow({
  tone,
  glyph,
  label,
  value,
}: {
  tone: "correct" | "incorrect";
  glyph: string;
  label?: string;
  value: string;
}) {
  const isCorrect = tone === "correct";
  const accent = isCorrect ? "#5D7052" : "#A85448";
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg px-3.5 py-2.5",
        isCorrect ? "bg-[#5D7052]/[0.06]" : "bg-[#A85448]/[0.06]",
      )}
    >
      <span
        className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border bg-white text-[0.7rem] font-bold leading-none"
        style={{ borderColor: accent, color: accent }}
        aria-hidden
      >
        {glyph}
      </span>
      <div className="flex min-w-0 flex-1 gap-2 text-sm leading-6">
        {label ? (
          <span className="w-[92px] shrink-0 whitespace-nowrap text-xs font-medium leading-6 text-[#676256]">
            {label}
          </span>
        ) : null}
        <span
          className="min-w-0 font-semibold"
          style={{ color: isCorrect ? "#2C2C24" : "#A85448" }}
        >
          {value}
        </span>
      </div>
    </div>
  );
}

/**
 * One per-item explanation in a review/mistake context. Pure presentational —
 * works as a server or client component. Gives the AI text a real structure:
 * a Q-badge + solid verdict pill, then a two-row answer COMPARISON (the
 * learner's answer above the correct answer, each in its own soft-tinted panel
 * so it stays legible with multi-word answers), then a "Why" eyebrow +
 * explanation. All visible strings are passed in so the same card renders
 * under both the `practice` and `mistakes` i18n namespaces.
 */
export function ExplanationCard({
  qLabel,
  status,
  statusLabel,
  whyLabel,
  explanation,
  answerLabel,
  correctAnswer,
  yourLabel,
  yourAnswer,
  className,
  children,
}: ExplanationCardProps) {
  const isCorrect = status === "correct";
  const rail = isCorrect ? "border-l-[#5D7052]" : "border-l-[#A85448]";
  const pill = isCorrect
    ? "bg-[#5D7052] text-white"
    : "bg-[#A85448] text-white";

  const showYours = !isCorrect && Boolean(yourAnswer);
  const hasComparison = showYours || Boolean(correctAnswer);

  return (
    <div
      className={cn(
        "rounded-2xl border border-[#DED8CF]/60 border-l-4 bg-[#FEFEFA] p-4 shadow-[0_1px_2px_rgba(44,44,36,0.04),0_4px_12px_rgba(44,44,36,0.03)]",
        rail,
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-[#DED8CF]/50 px-2 text-xs font-bold text-[#4A4A40]">
          {qLabel}
        </span>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wide",
            pill,
          )}
        >
          {statusLabel}
        </span>
      </div>

      {hasComparison ? (
        <div className="space-y-2">
          {showYours ? (
            <AnswerRow
              tone="incorrect"
              glyph="✗"
              label={yourLabel}
              value={yourAnswer as string}
            />
          ) : null}
          {correctAnswer ? (
            <AnswerRow
              tone="correct"
              glyph="✓"
              label={answerLabel}
              value={correctAnswer}
            />
          ) : null}
        </div>
      ) : null}

      <p className="mb-2 mt-4 text-[0.7rem] font-semibold uppercase tracking-wide text-[#676256]">
        {whyLabel}
      </p>
      <p className="text-[0.95rem] leading-relaxed text-[#2C2C24]">{explanation}</p>

      {children}
    </div>
  );
}
