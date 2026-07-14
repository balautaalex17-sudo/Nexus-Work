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

/**
 * One per-item explanation in a review/mistake context. Pure presentational —
 * works as a server or client component. Gives the AI text a real structure:
 * a Q-badge + pass/fail pill, then a two-row answer COMPARISON (the learner's
 * answer in clay above the correct answer in moss, each on its own accented
 * row so it stays legible with multi-word answers), then a "Why" eyebrow +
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
    ? "bg-[#5D7052]/10 text-[#5D7052]"
    : "bg-[#A85448]/10 text-[#A85448]";

  const showYours = !isCorrect && Boolean(yourAnswer);
  const hasComparison = showYours || Boolean(correctAnswer);

  return (
    <div
      className={cn(
        "rounded-2xl border border-[#DED8CF]/60 border-l-4 bg-[#FEFEFA] p-4",
        rail,
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-[#E6DCCD] px-2 text-xs font-bold text-[#4A4A40]">
          {qLabel}
        </span>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider",
            pill,
          )}
        >
          {statusLabel}
        </span>
      </div>

      {hasComparison ? (
        <div className="mb-3 space-y-1.5">
          {showYours ? (
            <p className="border-l-2 border-[#A85448]/50 pl-2.5 text-sm leading-6">
              <span className="mr-1.5 font-bold text-[#A85448]" aria-hidden>
                ✗
              </span>
              {yourLabel ? (
                <span className="text-[#676256]">{yourLabel} </span>
              ) : null}
              <span className="font-semibold text-[#A85448]">{yourAnswer}</span>
            </p>
          ) : null}
          {correctAnswer ? (
            <p className="border-l-2 border-[#5D7052]/50 pl-2.5 text-sm leading-6">
              <span className="mr-1.5 font-bold text-[#5D7052]" aria-hidden>
                ✓
              </span>
              {answerLabel ? (
                <span className="text-[#676256]">{answerLabel} </span>
              ) : null}
              <span className="font-semibold text-[#2C2C24]">{correctAnswer}</span>
            </p>
          ) : null}
        </div>
      ) : null}

      <p className="eyebrow mb-1.5">{whyLabel}</p>
      <p className="text-[0.95rem] leading-relaxed text-[#2C2C24]">{explanation}</p>

      {children}
    </div>
  );
}
