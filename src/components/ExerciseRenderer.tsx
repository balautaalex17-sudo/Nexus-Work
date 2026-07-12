"use client";

import { GappedText } from "@/components/exercises/GappedText";
import { KeyWordTransformation } from "@/components/exercises/KeyWordTransformation";
import { Listening } from "@/components/exercises/Listening";
import { ListeningSentenceCompletion } from "@/components/exercises/ListeningSentenceCompletion";
import { ListeningMultipleMatching } from "@/components/exercises/ListeningMultipleMatching";
import { ListeningInterview } from "@/components/exercises/ListeningInterview";
import { IeltsListeningCompletion } from "@/components/exercises/IeltsListeningCompletion";
import { IeltsListeningChoice } from "@/components/exercises/IeltsListeningChoice";
import { MultipleChoiceCloze } from "@/components/exercises/MultipleChoiceCloze";
import { MultipleMatching } from "@/components/exercises/MultipleMatching";
import { OpenCloze } from "@/components/exercises/OpenCloze";
import { ReadingMultipleChoice } from "@/components/exercises/ReadingMultipleChoice";
import { IeltsReadingTrueFalse } from "@/components/exercises/IeltsReadingTrueFalse";
import { IeltsReadingHeadings } from "@/components/exercises/IeltsReadingHeadings";
import { IeltsReadingCompletion } from "@/components/exercises/IeltsReadingCompletion";
import { WordFormation } from "@/components/exercises/WordFormation";
import { Writing } from "@/components/exercises/Writing";
import { Speaking } from "@/components/exercises/Speaking";
import { useTranslations } from "next-intl";
import type { ExerciseProps } from "@/components/exercises/shared";

export function ExerciseRenderer(props: ExerciseProps) {
  const t = useTranslations("practice");
  switch (props.exercise.type) {
    case "use_of_english_part1":
      return <MultipleChoiceCloze {...props} />;
    case "use_of_english_part2":
      return <OpenCloze {...props} />;
    case "use_of_english_part3":
      return <WordFormation {...props} />;
    case "use_of_english_part4":
      return <KeyWordTransformation {...props} />;
    case "reading_part5":
      return <ReadingMultipleChoice {...props} />;
    case "reading_part6":
      return <GappedText {...props} />;
    case "reading_part7":
      return <MultipleMatching {...props} />;
    case "ielts_reading_tfng":
      return <IeltsReadingTrueFalse {...props} />;
    case "ielts_reading_headings":
      return <IeltsReadingHeadings {...props} />;
    case "ielts_reading_completion":
      return <IeltsReadingCompletion {...props} />;
    case "dele_reading_matching":
      return <MultipleMatching {...props} />;
    case "dele_reading_gapped":
      return <GappedText {...props} />;
    case "dele_reading_cloze":
      return <MultipleChoiceCloze {...props} />;
    case "delf_reading_mcq":
    case "goethe_reading_mcq":
    case "toefl_reading_mcq":
      return <ReadingMultipleChoice {...props} />;
    case "delf_reading_matching":
    case "goethe_reading_matching":
      return <MultipleMatching {...props} />;
    case "delf_listening_mcq":
    case "goethe_listening_mcq":
    case "toefl_listening_mcq":
      return <IeltsListeningChoice {...props} />;
    case "delf_listening_matching":
    case "goethe_listening_matching":
      return <ListeningMultipleMatching {...props} />;
    case "writing_part1":
    case "writing_part2":
      return <Writing {...props} />;
    case "listening_part1":
      return <Listening {...props} />;
    case "listening_part2":
      return <ListeningSentenceCompletion {...props} />;
    case "listening_part3":
      return <ListeningMultipleMatching {...props} />;
    case "listening_part4":
      return <ListeningInterview {...props} />;
    case "ielts_listening_completion":
      return <IeltsListeningCompletion {...props} />;
    case "ielts_listening_mcq":
      return <IeltsListeningChoice {...props} />;
    case "dele_listening_mcq":
      return <IeltsListeningChoice {...props} />;
    case "dele_listening_matching":
      return <ListeningMultipleMatching {...props} />;
    case "speaking_part1":
    case "speaking_part2":
    case "speaking_part3":
    case "speaking_part4":
    case "ielts_speaking_part1":
    case "ielts_speaking_part2":
    case "ielts_speaking_part3":
    case "dele_speaking_monologo":
    case "dele_speaking_photo":
    case "delf_speaking_monologue":
    case "delf_speaking_interaction":
    case "goethe_speaking_monolog":
    case "goethe_speaking_interaction":
    case "toefl_speaking_independent":
    case "toefl_speaking_integrated":
      return <Speaking {...props} />;
    default:
      return <p>{t("unsupported")}</p>;
  }
}
