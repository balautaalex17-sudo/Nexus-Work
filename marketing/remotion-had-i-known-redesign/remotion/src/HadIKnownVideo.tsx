import { AbsoluteFill } from "remotion";
import { AnswerOption } from "./components/AnswerOption";
import { AnswerReveal } from "./components/AnswerReveal";
import { AudioDesign } from "./components/AudioDesign";
import { Countdown } from "./components/Countdown";
import { CTA } from "./components/CTA";
import { GrammarQuestion } from "./components/GrammarQuestion";
import { Hook } from "./components/Hook";
import { LoopTransition } from "./components/LoopTransition";
import { RuleTransformation } from "./components/RuleTransformation";
import { colors } from "./theme";

export const HadIKnownVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: colors.paper, overflow: "hidden" }}>
    <Hook />
    <GrammarQuestion />
    <RuleTransformation />
    <AnswerOption
      label="A"
      text="would study"
      index={0}
      entranceFrame={30}
    />
    <AnswerOption
      label="B"
      text="would have studied"
      index={1}
      entranceFrame={36}
      phraseOwnedByReveal
    />
    <AnswerOption
      label="C"
      text="studied"
      index={2}
      entranceFrame={42}
    />
    <Countdown />
    <AnswerReveal />
    <CTA />
    <LoopTransition />
    <AudioDesign />
  </AbsoluteFill>
);
