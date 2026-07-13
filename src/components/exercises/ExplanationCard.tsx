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
  /** Localized "Answer:" label. */
  answerLabel?: string;
  /** The correct answer, shown in the answer line. */
  correctAnswer?: string;
  /**
   * The fully-composed "you wrote X" content for a wrong answer (localized +
   * interpolated by the caller). Rendered in red, only when status is
   * "incorrect" and this is non-empty.
   */
  youWrote?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/**
 * One per-item explanation in a review/mistake context. Pure presentational —
 * works as a server or client component. Gives the AI text a real structure
 * (Q-badge, pass/fail pill, left accent rail, answer line, "Why" eyebrow)
 * instead of a flat grey paragraph. All visible strings are passed in so the
 * same card renders under both the `practice` and `mistakes` i18n namespaces.
 */
export function ExplanationCard({
  qLabel,
  status,
  statusLabel,
  whyLabel,
  explanation,
  answerLabel,
  correctAnswer,
  youWrote,
  className,
  children,
}: ExplanationCardProps) {
  const isCorrect = status === "correct";
  const rail = isCorrect ? "border-l-[#5D7052]" : "border-l-[#A85448]";
  const pill = isCorrect
    ? "bg-[#5D7052]/10 text-[#5D7052]"
    : "bg-[#A85448]/10 text-[#A85448]";

  const hasAnswerLine = Boolean(correctAnswer) || Boolean(youWrote);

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

      {hasAnswerLine ? (
        <div className="mb-3 space-y-1 text-sm">
          {correctAnswer ? (
            <p className="text-[#2C2C24]">
              {answerLabel ? (
                <span className="font-bold text-[#676256]">{answerLabel} </span>
              ) : null}
              <span className="font-semibold">{correctAnswer}</span>
            </p>
          ) : null}
          {!isCorrect && youWrote ? (
            <p className="text-[#A85448]">{youWrote}</p>
          ) : null}
        </div>
      ) : null}

      <p className="eyebrow mb-1.5">{whyLabel}</p>
      <p className="text-[0.95rem] leading-relaxed text-[#2C2C24]">{explanation}</p>

      {children}
    </div>
  );
}
