import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { colors } from "../theme";
import { PaperBackground } from "./components/PaperBackground";
import { SafeAreaOverlay } from "./components/SafeAreaOverlay";
import { ChoiceScene } from "./scenes/ChoiceScene";
import { HookScene } from "./scenes/HookScene";
import { PatternScene } from "./scenes/PatternScene";
import { RevealScene } from "./scenes/RevealScene";
import { TakeawayScene } from "./scenes/TakeawayScene";
import { TestScene } from "./scenes/TestScene";

export type ThirdConditionalVideoProps = {
  showSafeArea?: boolean;
};

export const ThirdConditionalVideo: React.FC<ThirdConditionalVideoProps> = ({
  showSafeArea = false,
}) => (
  <AbsoluteFill
    name="Nexas Work third conditional paper timeline"
    style={{ backgroundColor: colors.canvas, overflow: "hidden" }}
  >
    <PaperBackground />

    <Sequence name="Scene 1 - hook" durationInFrames={60}>
      <HookScene />
    </Sequence>
    <Sequence name="Scene 2 - choose A or B" from={42} durationInFrames={94}>
      <ChoiceScene />
    </Sequence>
    <Sequence name="Scene 3 - test the structures" from={126} durationInFrames={118}>
      <TestScene />
    </Sequence>
    <Sequence name="Scene 4 - reveal B" from={231} durationInFrames={73}>
      <RevealScene />
    </Sequence>
    <Sequence name="Scene 5 - explain the pattern" from={276} durationInFrames={104}>
      <PatternScene />
    </Sequence>
    <Sequence name="Scene 6 - final takeaway" from={380} durationInFrames={52}>
      <TakeawayScene />
    </Sequence>

    <Sequence
      name="Eliza question and decision pause"
      from={12}
      durationInFrames={97}
      layout="none"
    >
      <Audio
        name="Eliza question at native slow pace"
        src={staticFile("audio/third-conditional-eliza-voiceover.mp3")}
        trimAfter={97}
        volume={1.08}
      />
    </Sequence>
    <Sequence
      name="Eliza pause-to-choose cue"
      from={90}
      durationInFrames={46}
      layout="none"
    >
      <Audio
        name="Eliza says pause to choose"
        src={staticFile("audio/third-conditional-eliza-pause.mp3")}
        volume={1.08}
      />
    </Sequence>
    <Sequence
      name="Eliza explanation after decision hold"
      from={140}
      durationInFrames={215}
      layout="none"
    >
      <Audio
        name="Eliza explanation at native slow pace"
        src={staticFile("audio/third-conditional-eliza-voiceover.mp3")}
        trimBefore={97}
        volume={1.08}
      />
    </Sequence>
    <Audio
      name="Restrained paper timeline sound design"
      src={staticFile("audio/third-conditional-paper-timeline.wav")}
      volume={(frame) =>
        interpolate(frame, [0, 9, 366, 384, 426, 431], [0.24, 0.3, 0.3, 0.38, 0.38, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      }
    />
    <SafeAreaOverlay show={showSafeArea} />
  </AbsoluteFill>
);
