import { getTranslations } from "next-intl/server";
import type { Exercise } from "@/lib/exercises/types";
import { partIdByType } from "@/lib/exercises/types";
import {
  describeExerciseItem,
  formatPartLabel,
  itemKeysForExercise,
} from "@/lib/exercises/itemDetails";
import { PART_INSTRUCTIONS, PART_QUESTION_RANGE } from "@/lib/exercises/questionNumbers";
import { listeningSegments } from "@/lib/listening/audioKeys";
import { isListeningSlug, isSpeakingSlug } from "@/lib/exams/slugs";

// Static, input-free render of an exercise for printing / Save-as-PDF. Reads the
// same data accessors the mistake hub uses (itemKeysForExercise +
// describeExerciseItem), so it covers every reading / Use of English / listening
// part with no per-type code. Listening degrades to its tapescript + a note
// (audio can't be printed). Writing/speaking render their task prompt only.

function optionLetter(i: number): string {
  return String.fromCharCode("A".charCodeAt(0) + i);
}

interface PrintItem {
  qno: number;
  prompt: string;
  context?: string;
  choices?: string[];
  correctAnswer: string;
}

function collectItems(exercise: Exercise): { sharedContext?: string; items: PrintItem[] } {
  const part = partIdByType[exercise.type];
  const range = PART_QUESTION_RANGE[part];
  const keys = itemKeysForExercise(exercise);
  const items: PrintItem[] = [];
  let sharedContext: string | undefined;

  keys.forEach((key, i) => {
    const d = describeExerciseItem(exercise, key);
    if (!d) return;
    if (i === 0 && d.context) sharedContext = d.context;
    items.push({
      qno: range ? range.start + i : i + 1,
      prompt: d.prompt,
      context: d.context && d.context !== sharedContext ? d.context : undefined,
      choices: d.choices,
      correctAnswer: d.correctAnswer,
    });
  });

  return { sharedContext, items };
}

async function Tapescript({ exercise }: { exercise: Exercise }) {
  const segments = listeningSegments(exercise);
  if (segments.length === 0) return null;
  const t = await getTranslations("print");
  return (
    <div className="print-tapescript">
      <h4>{t("tapescriptHeading")}</h4>
      {segments.map((seg, si) => (
        <div key={seg.id ?? si} className="print-tapescript-seg">
          {segments.length > 1 ? (
            <p className="print-tapescript-label">{t("extract", { number: si + 1 })}</p>
          ) : null}
          {seg.lines.map((line, li) => (
            <p key={li}>{line.text}</p>
          ))}
        </div>
      ))}
    </div>
  );
}

export async function PrintableExercise({
  exercise,
  showAnswers = false,
}: {
  exercise: Exercise;
  showAnswers?: boolean;
}) {
  const t = await getTranslations("print");
  const part = partIdByType[exercise.type];
  const instr = PART_INSTRUCTIONS[part];
  const isListening = isListeningSlug(part);
  const isWriting = part.startsWith("writing_");
  const isSpeaking = isSpeakingSlug(part);
  const { sharedContext, items } = collectItems(exercise);

  return (
    <section className="print-part">
      <h2 className="print-part-heading">{instr?.heading ?? formatPartLabel(part)}</h2>
      {instr?.instruction ? <p className="print-instruction">{instr.instruction}</p> : null}
      {exercise.title ? <h3 className="print-title">{exercise.title}</h3> : null}

      {sharedContext && !isListening ? (
        <div className="print-passage">{sharedContext}</div>
      ) : null}

      {isListening ? <Tapescript exercise={exercise} /> : null}

      {isWriting || isSpeaking ? (
        <p className="print-task-only">
          {isWriting ? t("writeOnPaper") : t("spokenTask")}
        </p>
      ) : (
        <ol className="print-items">
          {items.map((item) => (
            <li key={item.qno} className="print-item">
              <span className="print-qno">{item.qno}.</span>
              <span className="print-prompt">{item.prompt}</span>
              {item.context ? <div className="print-item-context">{item.context}</div> : null}
              {item.choices ? (
                <ul className="print-choices">
                  {item.choices.map((c, ci) => (
                    <li key={ci}>
                      <span className="print-choice-letter">{optionLetter(ci)}</span> {c}
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="print-blank">__________________________</span>
              )}
              {showAnswers ? (
                <span className="print-inline-answer">
                  {t("answerLabel", { answer: item.correctAnswer })}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export async function PrintableAnswerKey({ exercises }: { exercises: Exercise[] }) {
  const sections = exercises
    .map((exercise) => {
      const part = partIdByType[exercise.type];
      if (part.startsWith("writing_") || isSpeakingSlug(part)) return null;
      const { items } = collectItems(exercise);
      if (items.length === 0) return null;
      return { label: formatPartLabel(part), items };
    })
    .filter((s): s is { label: string; items: PrintItem[] } => s !== null);

  if (sections.length === 0) return null;

  const t = await getTranslations("print");

  return (
    <section className="print-answer-key">
      <h2 className="print-part-heading">{t("answerKey")}</h2>
      {sections.map((section, si) => (
        <div key={si} className="print-key-section">
          <h3 className="print-title">{section.label}</h3>
          <ul className="print-key-list">
            {section.items.map((item) => (
              <li key={item.qno}>
                <span className="print-qno">{item.qno}.</span> {item.correctAnswer}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function PrintableTest({
  exercises,
  title,
  showAnswers = false,
  includeKey = true,
}: {
  exercises: Exercise[];
  title?: string;
  showAnswers?: boolean;
  includeKey?: boolean;
}) {
  return (
    <div className="print-sheet">
      {title ? <h1 className="print-doc-title">{title}</h1> : null}
      {exercises.map((exercise, i) => (
        <PrintableExercise key={i} exercise={exercise} showAnswers={showAnswers} />
      ))}
      {includeKey ? <PrintableAnswerKey exercises={exercises} /> : null}
    </div>
  );
}
