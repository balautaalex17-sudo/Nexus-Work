import { Audio } from "@remotion/media";
import { AbsoluteFill, Series, staticFile } from "remotion";
import { SafeAreaOverlay } from "../recognition-recall/components/EditorialSystem";
import { colors } from "../theme";
import { needntHaveDurations, type NeedntHaveProps } from "./content";
import { ComparisonScene } from "./scenes/ComparisonScene";
import { DidntNeedToScene } from "./scenes/DidntNeedToScene";
import { HookScene } from "./scenes/HookScene";
import { NeedntHaveScene } from "./scenes/NeedntHaveScene";
import { QuickCheckScene } from "./scenes/QuickCheckScene";
import { ResetScene } from "./scenes/ResetScene";
import { SetupScene } from "./scenes/SetupScene";
import { TakeawayScene } from "./scenes/TakeawayScene";

export const NeedntHaveVideo: React.FC<NeedntHaveProps> = (props) => (
  <AbsoluteFill style={{ backgroundColor: colors.canvas }}>
    <Series>
      <Series.Sequence
        durationInFrames={needntHaveDurations.hook}
        name="01 Immediate contrast hook"
      >
        <HookScene />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={needntHaveDurations.setup}
        name="02 Dinner already covered"
      >
        <SetupScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={needntHaveDurations.needntHave}
        name="03 Needn't have means action happened"
      >
        <NeedntHaveScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={needntHaveDurations.reset}
        name="04 Reset action state"
      >
        <ResetScene />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={needntHaveDurations.didntNeedTo}
        name="05 Didn't need to leaves action unspecified"
      >
        <DidntNeedToScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={needntHaveDurations.comparison}
        name="06 Direct meaning comparison"
      >
        <ComparisonScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={needntHaveDurations.quickCheck}
        name="07 Viewer quick check"
      >
        <QuickCheckScene />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={needntHaveDurations.takeaway}
        name="08 Final takeaway"
      >
        <TakeawayScene />
      </Series.Sequence>
    </Series>
    <Audio
      name="Restrained paper-and-state sound design"
      src={staticFile("audio/neednt-have-sound-design.wav")}
      volume={0.16}
    />
    <Audio
      name="Eliza: continuous grammar explanation"
      src={staticFile(props.voiceoverFile)}
      playbackRate={1}
      volume={1}
    />
    <SafeAreaOverlay show={props.showSafeArea} />
  </AbsoluteFill>
);
