import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, Series, staticFile } from "remotion";
import { SafeAreaOverlay } from "../recognition-recall/components/EditorialSystem";
import { colors } from "../theme";
import {
  needntHaveDurations,
  needntHaveVoiceoverCues,
  type NeedntHaveProps,
} from "./content";
import { ComparisonScene } from "./scenes/ComparisonScene";
import { DidntNeedToScene } from "./scenes/DidntNeedToScene";
import { HookScene } from "./scenes/HookScene";
import { NeedntHaveScene } from "./scenes/NeedntHaveScene";
import { QuickCheckScene } from "./scenes/QuickCheckScene";
import { ResetScene } from "./scenes/ResetScene";
import { SetupScene } from "./scenes/SetupScene";
import { TakeawayScene } from "./scenes/TakeawayScene";

const VoiceoverCue: React.FC<{
  file: string;
  from: number;
  name: string;
}> = ({ file, from, name }) => (
  <Sequence from={from} name={name} layout="none">
    <Audio src={staticFile(file)} playbackRate={1} volume={1} />
  </Sequence>
);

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
    <VoiceoverCue
      file={props.voiceoverFiles.hook}
      from={needntHaveVoiceoverCues.hook}
      name="Jessica: these look almost the same"
    />
    <VoiceoverCue
      file={props.voiceoverFiles.setup}
      from={needntHaveVoiceoverCues.setup}
      name="Jessica: dinner was already covered"
    />
    <VoiceoverCue
      file={props.voiceoverFiles.needntHave}
      from={needntHaveVoiceoverCues.needntHave}
      name="Jessica: needn't have meaning"
    />
    <VoiceoverCue
      file={props.voiceoverFiles.didntNeedTo}
      from={needntHaveVoiceoverCues.didntNeedTo}
      name="Jessica: didn't need to meaning"
    />
    <VoiceoverCue
      file={props.voiceoverFiles.comparison}
      from={needntHaveVoiceoverCues.comparison}
      name="Jessica: direct comparison"
    />
    <VoiceoverCue
      file={props.voiceoverFiles.quickCheckQuestion}
      from={needntHaveVoiceoverCues.quickCheckQuestion}
      name="Jessica: quick-check question"
    />
    <VoiceoverCue
      file={props.voiceoverFiles.quickCheckAnswer}
      from={needntHaveVoiceoverCues.quickCheckAnswer}
      name="Jessica: quick-check answer"
    />
    <VoiceoverCue
      file={props.voiceoverFiles.takeaway}
      from={needntHaveVoiceoverCues.takeaway}
      name="Jessica: final takeaway"
    />
    <SafeAreaOverlay show={props.showSafeArea} />
  </AbsoluteFill>
);
