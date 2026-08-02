import { Audio } from "@remotion/media";
import { TransitionSeries } from "@remotion/transitions";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { colors } from "../theme";
import { ExplanationScene } from "./scenes/ExplanationScene";
import { HookScene } from "./scenes/HookScene";
import { PayoffScene } from "./scenes/PayoffScene";
import { ProblemScene } from "./scenes/ProblemScene";
import { SolutionScene } from "./scenes/SolutionScene";

const totalFrames = 298;

// Eliza voice ID: ut2XM2wJyIZLTtW6lFzZ. Generated at 0.93x speed with lower
// stability and moderate style. Every cut stays inside a natural pause.
const voiceoverSections = [
  { name: "Hook voiceover", from: 0, trimBefore: 3, trimAfter: 58 },
  { name: "Question voiceover", from: 55, trimBefore: 72, trimAfter: 107 },
  { name: "Explanation voiceover", from: 90, trimBefore: 133, trimAfter: 186 },
  { name: "Isolated-words voiceover", from: 159, trimBefore: 186, trimAfter: 236 },
  { name: "Context voiceover", from: 204, trimBefore: 236, trimAfter: 264 },
  { name: "Nexas payoff voiceover", from: 239, trimBefore: 264, trimAfter: 323 },
] as const;

export const WhyForgetWordsVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: colors.canvas }}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={55} name="Hook: thousands of words">
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={35} name="Tension: connections disappear">
        <ProblemScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={82} name="Explanation: memory needs connections">
        <ExplanationScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={67} name="Example: abandon in context">
        <SolutionScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Sequence durationInFrames={59} name="Payoff: Nexas Work next step">
        <PayoffScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Sequence durationInFrames={totalFrames} premountFor={30} name="Nexas editorial sound design">
      <Audio
        src={staticFile("audio/forget-words-soundbed.wav")}
        volume={(frame) =>
          interpolate(frame, [0, 6, 292, 297], [0.16, 0.3, 0.3, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />
    </Sequence>
    {voiceoverSections.map(({ name, from, trimBefore, trimAfter }) => (
      <Sequence
        key={name}
        from={from}
        durationInFrames={trimAfter - trimBefore}
        premountFor={30}
        name={name}
      >
        <Audio
          src={staticFile("audio/forget-words-eliza-voiceover.mp3")}
          trimBefore={trimBefore}
          trimAfter={trimAfter}
          volume={1.55}
        />
      </Sequence>
    ))}
  </AbsoluteFill>
);
