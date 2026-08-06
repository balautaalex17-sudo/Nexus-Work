import { useCurrentFrame } from "remotion";
import type { ConfusingWordContrastProps } from "../content";
import {
  ComparisonCanvas,
  ConfusingWordCard,
  EfficiencyGauge,
  FailedMeaningConnection,
  MeaningLabel,
  SentenceGap,
  comparisonProgress,
} from "../components/ComparisonSystem";

export const SecondTestScene: React.FC<ConfusingWordContrastProps> = ({
  firstWord,
  secondWord,
  sharedStem,
  secondSentenceLead,
  secondSentenceTail,
  secondMeaningLabel,
}) => {
  const frame = useCurrentFrame();
  const wrongEnter = comparisonProgress(frame, 3, 11);
  const wrongReturn = comparisonProgress(frame, 17, 23);
  const failure =
    comparisonProgress(frame, 10, 13) *
    (1 - comparisonProgress(frame, 18, 22));
  const correctEnter = comparisonProgress(frame, 23, 32);
  const answer = comparisonProgress(frame, 31, 35);
  const gauge = comparisonProgress(frame, 34, 42);
  const maxLength = Math.max(firstWord.length, secondWord.length);

  return (
    <ComparisonCanvas name="05 Economical sentence test">
      <SentenceGap
        lead={secondSentenceLead}
        tail={secondSentenceTail}
        answer={secondWord}
        answerTone="economical"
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
        tone={failure > 0.08 ? "error" : "neutral"}
        opacity={1 - correctEnter * 0.76}
        style={{
          left: 220 + wrongEnter * 130 - wrongReturn * 130,
          top: 915 - wrongEnter * 425 + wrongReturn * 425,
          rotate: `${failure * 1.2}deg`,
          zIndex: 23,
        }}
        name="Economic rejected sentence choice"
      />
      <ConfusingWordCard
        word={secondWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        width={300}
        height={88}
        fontSize={42}
        opacity={1 - answer}
        style={{
          left: 560 - correctEnter * 210,
          top: 915 - correctEnter * 425,
          zIndex: 24,
        }}
        name="Economical correct sentence choice"
      />

      <FailedMeaningConnection opacity={failure} top={730} />
      <MeaningLabel
        tone="economical"
        opacity={comparisonProgress(frame, 34, 39)}
        top={1125}
      >
        {secondMeaningLabel.toUpperCase()}
      </MeaningLabel>
      <EfficiencyGauge
        progress={gauge}
        left={395}
        top={1260}
        scale={0.58}
      />
    </ComparisonCanvas>
  );
};
