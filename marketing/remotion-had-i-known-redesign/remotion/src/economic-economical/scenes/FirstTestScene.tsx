import { useCurrentFrame } from "remotion";
import type { ConfusingWordContrastProps } from "../content";
import {
  ComparisonCanvas,
  ConfusingWordCard,
  FailedMeaningConnection,
  MeaningLabel,
  SentenceGap,
  comparisonProgress,
} from "../components/ComparisonSystem";

export const FirstTestScene: React.FC<ConfusingWordContrastProps> = ({
  firstWord,
  secondWord,
  sharedStem,
  firstSentenceLead,
  firstSentenceTail,
  firstMeaningLabel,
}) => {
  const frame = useCurrentFrame();
  const wrongEnter = comparisonProgress(frame, 3, 11);
  const wrongReturn = comparisonProgress(frame, 17, 23);
  const failure =
    comparisonProgress(frame, 10, 13) *
    (1 - comparisonProgress(frame, 18, 22));
  const correctEnter = comparisonProgress(frame, 22, 31);
  const answer = comparisonProgress(frame, 30, 34);
  const maxLength = Math.max(firstWord.length, secondWord.length);

  return (
    <ComparisonCanvas name="03 Economic sentence test">
      <SentenceGap
        lead={firstSentenceLead}
        tail={firstSentenceTail}
        answer={firstWord}
        answerTone="economic"
        instability={failure}
        answerOpacity={answer}
        top={250}
      />

      <ConfusingWordCard
        word={firstWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        width={300}
        height={88}
        fontSize={42}
        opacity={1 - answer}
        style={{
          left: 220 + correctEnter * 130,
          top: 915 - correctEnter * 425,
          zIndex: 24,
        }}
        name="Economic correct sentence choice"
      />
      <ConfusingWordCard
        word={secondWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        width={300}
        height={88}
        fontSize={42}
        tone={failure > 0.08 ? "error" : "neutral"}
        opacity={1 - correctEnter * 0.76}
        style={{
          left: 560 - wrongEnter * 210 + wrongReturn * 210,
          top: 915 - wrongEnter * 425 + wrongReturn * 425,
          rotate: `${failure * -1.2}deg`,
          zIndex: 23,
        }}
        name="Economical rejected sentence choice"
      />

      <FailedMeaningConnection opacity={failure} top={730} />
      <MeaningLabel
        tone="economic"
        opacity={comparisonProgress(frame, 33, 38)}
        top={1160}
      >
        {firstMeaningLabel.toUpperCase()}
      </MeaningLabel>
    </ComparisonCanvas>
  );
};
