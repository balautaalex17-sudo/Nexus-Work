import { Audio } from "@remotion/media";
import { Sequence, staticFile } from "remotion";

export const AudioDesign: React.FC = () => (
  <>
    <Sequence durationInFrames={270} premountFor={30}>
      <Audio src={staticFile("audio/editorial-sfx.wav")} volume={0.68} />
    </Sequence>
    <Sequence from={47} durationInFrames={49} premountFor={30}>
      <Audio src={staticFile("audio/question-anaya.wav")} volume={0.96} />
    </Sequence>
    <Sequence from={126} durationInFrames={42} premountFor={30}>
      <Audio src={staticFile("audio/reveal-anaya.wav")} volume={0.98} />
    </Sequence>
    <Sequence from={184} durationInFrames={56} premountFor={30}>
      <Audio src={staticFile("audio/rule-anaya.wav")} volume={0.98} />
    </Sequence>
  </>
);
