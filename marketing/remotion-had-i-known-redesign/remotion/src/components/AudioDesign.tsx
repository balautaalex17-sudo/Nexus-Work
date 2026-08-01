import { Audio } from "@remotion/media";
import { Sequence, staticFile } from "remotion";

export const AudioDesign: React.FC = () => (
  <>
    <Sequence durationInFrames={441} premountFor={30}>
      <Audio src={staticFile("audio/editorial-sfx.wav")} volume={0.74} />
    </Sequence>
    <Sequence from={1} durationInFrames={18} premountFor={30}>
      <Audio src={staticFile("audio/hook-anaya.wav")} volume={0.96} />
    </Sequence>
    <Sequence from={19} durationInFrames={49} premountFor={30}>
      <Audio src={staticFile("audio/question-anaya.wav")} volume={0.96} />
    </Sequence>
    <Sequence from={145} durationInFrames={42} premountFor={30}>
      <Audio src={staticFile("audio/reveal-anaya.wav")} volume={0.98} />
    </Sequence>
    <Sequence from={202} durationInFrames={56} premountFor={30}>
      <Audio src={staticFile("audio/rule-anaya.wav")} volume={0.98} />
    </Sequence>
  </>
);
