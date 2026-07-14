import { getTranslations } from "next-intl/server";
import { partIdByType, type Exercise } from "@/lib/exercises/types";
import {
  describeExerciseItem,
  itemKeysForExercise,
  questionNumberForKey,
} from "@/lib/exercises/itemDetails";
import { ExplanationCard } from "@/components/exercises/ExplanationCard";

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
 *
 * Only the items the learner got WRONG are shown here — correct answers are
 * already marked green inline in the exercise itself during review, so a card
 * for each would be redundant (matches how every exercise part reviews).
 * Renders nothing when there are no explanations, or no wrong items.
 */
export async function AnswerExplanations({
  exercise,
  explanations,
  results,
  userAnswers,
}: AnswerExplanationsProps) {
  const keys = itemKeysForExercise(exercise).filter(
    (key) => explanations[key]?.trim() && results[key] !== true,
  );
  if (keys.length === 0) return null;

  const t = await getTranslations("practice");
  const part = partIdByType[exercise.type];

  return (
    <div className="mx-auto mt-10 w-full max-w-[960px]">
      <h2 className="font-display text-2xl text-[#2C2C24]">{t("answers.title")}</h2>
      <p className="mb-4 text-sm text-[#676256]">{t("answers.subtitle")}</p>
      <div className="flex flex-col gap-3">
        {keys.map((key) => {
          const details = describeExerciseItem(exercise, key);
          const yours = (userAnswers[key] ?? "").trim();
          return (
            <ExplanationCard
              key={key}
              qLabel={t("answers.q", { number: questionNumberForKey(part, key) })}
              status="incorrect"
              statusLabel={t("answers.incorrect")}
              answerLabel={t("answers.answer")}
              correctAnswer={details?.correctAnswer}
              yourLabel={t("answers.youWroteLabel")}
              yourAnswer={yours || undefined}
              whyLabel={t("answers.why")}
              explanation={explanations[key]}
            />
          );
        })}
      </div>
    </div>
  );
}
