import { Audio } from "@remotion/media";
import { TransitionSeries } from "@remotion/transitions";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { ExplanationScene } from "./scenes/ExplanationScene";
import { HookScene } from "./scenes/HookScene";
import { PayoffScene } from "./scenes/PayoffScene";
import { ProblemScene } from "./scenes/ProblemScene";
import { SolutionScene } from "./scenes/SolutionScene";

export const WhyForgetWordsVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0B1020" }}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={45} name="Hook: 5000 words">
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={45} name="Problem: words disappear">
        <ProblemScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={105} name="Explanation: connections win">
        <ExplanationScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={60} name="Solution: context map">
        <SolutionScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={45} name="Payoff: Nexas Work">
        <PayoffScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Sequence durationInFrames={298} premountFor={30} name="Original sound design">
      <Audio src={staticFile("audio/forget-words-soundbed.wav")} volume={0.8} />
    </Sequence>
  </AbsoluteFill>
);
