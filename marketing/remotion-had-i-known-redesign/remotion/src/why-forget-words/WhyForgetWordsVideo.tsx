import { Audio } from "@remotion/media";
import { TransitionSeries } from "@remotion/transitions";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { colors } from "../theme";
import { ExplanationScene } from "./scenes/ExplanationScene";
import { HookScene } from "./scenes/HookScene";
import { PayoffScene } from "./scenes/PayoffScene";
import { ProblemScene } from "./scenes/ProblemScene";
import { SolutionScene } from "./scenes/SolutionScene";

export const WhyForgetWordsVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: colors.canvas }}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={42} name="Hook: thousands of words">
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={42} name="Tension: connections disappear">
        <ProblemScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={90} name="Explanation: memory needs connections">
        <ExplanationScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={72} name="Example: abandon in context">
        <SolutionScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={52} name="Payoff: Nexas Work next step">
        <PayoffScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Sequence durationInFrames={298} premountFor={30} name="Nexas editorial sound design">
      <Audio src={staticFile("audio/forget-words-soundbed.wav")} volume={0.72} />
    </Sequence>
  </AbsoluteFill>
);
