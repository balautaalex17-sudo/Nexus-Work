import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { AnswerOption } from "./components/AnswerOption";
import { AnswerReveal } from "./components/AnswerReveal";
import { AudioDesign } from "./components/AudioDesign";
import { CaptionTrack } from "./components/Captions";
import { Countdown } from "./components/Countdown";
import { CTA } from "./components/CTA";
import { GrammarQuestion } from "./components/GrammarQuestion";
import { Hook } from "./components/Hook";
import { LoopTransition } from "./components/LoopTransition";
import { RuleTransformation } from "./components/RuleTransformation";
import { StudyDesk } from "./components/StudyDesk";
import { colors } from "./theme";
import type { GrammarShortProps } from "./videoData";

export const HadIKnownVideo: React.FC<GrammarShortProps> = (props) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{ backgroundColor: colors.charcoal, overflow: "hidden" }}
    >
      <AbsoluteFill
        style={{
          scale: interpolate(
            frame,
            [0, 20, 143, 150, 160, 198, 224, 323, 342, 419, 440],
            [
              1.025, 1, 1, 1.035, 1.012, 1.012, 1.055, 1.055, 1.018, 1.018,
              1.025,
            ],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.23, 1, 0.32, 1),
              output: "perceptual-scale",
            },
          ),
          translate: interpolate(
            frame,
            [0, 198, 224, 323, 342, 419, 440],
            [
              "0px 0px",
              "0px 0px",
              "0px -46px",
              "0px -46px",
              "0px 0px",
              "0px 0px",
              "0px 0px",
            ],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.23, 1, 0.32, 1),
            },
          ),
        }}
      >
        <StudyDesk />
        <Hook level={props.level} hook={props.hook} />
        <GrammarQuestion
          questionLead={props.questionLead}
          questionTail={props.questionTail}
        />
        {props.options.map((option, index) => (
          <AnswerOption
            key={option}
            label={String.fromCharCode(65 + index)}
            text={option}
            index={index}
            studentPick={props.studentPick}
            phraseOwnedByReveal={index === props.correctPick}
          />
        ))}
        <Countdown />
        <AnswerReveal
          answer={props.options[props.correctPick]}
          correctLabel={String.fromCharCode(65 + props.correctPick)}
        />
        <RuleTransformation
          invertedClause={props.invertedClause}
          expandedClause={props.expandedClause}
          resultFormula={props.resultFormula}
        />
        <CTA
          wrongAnswer={props.options[props.studentPick]}
          analysis={props.analysis}
          weakSkill={props.weakSkill}
          nextPracticeCount={props.nextPracticeCount}
        />
        <LoopTransition />
      </AbsoluteFill>
      <CaptionTrack />
      <AudioDesign />
    </AbsoluteFill>
  );
};
