import { AbsoluteFill } from "remotion";
import { AudioDesign } from "./components/AudioDesign";
import { CaptionTrack } from "./components/Captions";
import { Cursor } from "./components/Cursor";
import { HookText } from "./components/HookText";
import { RealNexasScreen } from "./components/RealNexasScreen";
import { colors } from "./theme";
import type { GrammarShortProps } from "./videoData";

export const HadIKnownVideo: React.FC<GrammarShortProps> = (props) => (
  <AbsoluteFill style={{ backgroundColor: colors.canvas, overflow: "hidden" }}>
    <RealNexasScreen
      blankCapture={props.blankCapture}
      selectedCapture={props.selectedCapture}
      reviewCapture={props.reviewCapture}
      mistakeCapture={props.mistakeCapture}
    />
    <HookText
      level={props.level}
      lead={props.hookLead}
      payoff={props.hookPayoff}
      wrongAnswer={props.wrongAnswer}
      correctAnswer={props.correctAnswer}
    />
    <Cursor />
    <CaptionTrack />
    <AudioDesign />
  </AbsoluteFill>
);
