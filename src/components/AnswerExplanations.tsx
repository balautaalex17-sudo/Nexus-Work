import { partIdByType, type Exercise } from "@/lib/exercises/types";
import {
  describeExerciseItem,
  itemKeysForExercise,
  questionNumberForKey,
} from "@/lib/exercises/itemDetails";

interface AnswerExplanationsProps {
  exercise: Exercise;
  explanations: Record<string, string>;
  results: Record<string, boolean>;
  userAnswers: Record<string, string>;
}

/**
 * Review-time "why each answer is right/wrong" panel. Renders below the
 * exercise, keyed by item, using the shared describeExerciseItem seam so it
 * works for every part without touching the individual exercise components.
 * Renders nothing when there are no explanations (old attempts, or parts the
 * explainer doesn't cover).
 */
export function AnswerExplanations({
  exercise,
  explanations,
  results,
  userAnswers,
}: AnswerExplanationsProps) {
  const keys = itemKeysForExercise(exercise).filter((key) => explanations[key]?.trim());
  if (keys.length === 0) return null;

  const part = partIdByType[exercise.type];

  return (
    <div className="mx-auto mt-10 w-full max-w-[960px]">
      <h2 className="font-display text-2xl text-[#2C2C24]">Why these answers</h2>
      <p className="mb-4 text-sm text-[#78786C]">A short explanation for each question.</p>
      <div className="flex flex-col gap-3">
        {keys.map((key) => {
          const details = describeExerciseItem(exercise, key);
          const correct = results[key] === true;
          const yours = (userAnswers[key] ?? "").trim();
          return (
            <div key={key} className="rounded-2xl border border-[#DED8CF]/60 bg-[#FEFEFA] p-4">
              <div className="mb-1.5 flex items-center gap-2">
                <span className="inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-[#E6DCCD] px-2 text-xs font-bold text-[#4A4A40]">
                  Q{questionNumberForKey(part, key)}
                </span>
                <span
                  className={
                    correct
                      ? "text-xs font-bold uppercase tracking-wider text-[#5D7052]"
                      : "text-xs font-bold uppercase tracking-wider text-[#A85448]"
                  }
                >
                  {correct ? "Correct" : "Incorrect"}
                </span>
              </div>
              {details?.correctAnswer ? (
                <p className="mb-2 text-sm text-[#2C2C24]">
                  <span className="font-bold">Answer:</span> {details.correctAnswer}
                  {!correct && yours ? (
                    <span className="text-[#A85448]"> · you wrote &ldquo;{yours}&rdquo;</span>
                  ) : null}
                </p>
              ) : null}
              <p className="text-sm leading-relaxed text-[#4A4A40]">{explanations[key]}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
