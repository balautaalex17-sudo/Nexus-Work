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

// Eliza voice ID: ut2XM2wJyIZLTtW6lFzZ. The trim points sit inside natural
// sentence pauses, keeping the original ElevenLabs delivery at 1.00x speed.
const voiceoverSections = [
  { name: "Hook voiceover", from: 0, trimBefore: 0, trimAfter: 40 },
  { name: "Question voiceover", from: 42, trimBefore: 40, trimAfter: 73 },
  { name: "Explanation voiceover", from: 84, trimBefore: 73, trimAfter: 114 },
  { name: "Context voiceover", from: 174, trimBefore: 114, trimAfter: 179 },
  { name: "Nexas payoff voiceover", from: 239, trimBefore: 179, trimAfter: 238 },
] as const;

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
          volume={1.35}
        />
      </Sequence>
    ))}
  </AbsoluteFill>
);
