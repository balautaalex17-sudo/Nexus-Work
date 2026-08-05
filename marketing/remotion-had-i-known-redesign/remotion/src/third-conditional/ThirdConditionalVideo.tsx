import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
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

    <Sequence name="Scene 1 - hook" durationInFrames={39}>
      <HookScene />
    </Sequence>
    <Sequence name="Scene 2 - choose A or B" from={33} durationInFrames={79}>
      <ChoiceScene />
    </Sequence>
    <Sequence name="Scene 3 - test the structures" from={100} durationInFrames={79}>
      <TestScene />
    </Sequence>
    <Sequence name="Scene 4 - reveal B" from={171} durationInFrames={50}>
      <RevealScene />
    </Sequence>
    <Sequence name="Scene 5 - explain the pattern" from={219} durationInFrames={58}>
      <PatternScene />
    </Sequence>
    <Sequence name="Scene 6 - final takeaway" from={270} durationInFrames={27}>
      <TakeawayScene />
    </Sequence>

    <Audio
      name="Restrained paper timeline sound design"
      src={staticFile("audio/third-conditional-paper-timeline.wav")}
      volume={0.62}
    />
    <SafeAreaOverlay show={showSafeArea} />
  </AbsoluteFill>
);
