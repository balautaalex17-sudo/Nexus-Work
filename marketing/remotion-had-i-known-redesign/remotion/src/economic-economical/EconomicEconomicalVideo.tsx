import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, Series, staticFile } from "remotion";
import { colors } from "../theme";
import {
  confusingWordDurations,
  confusingWordVoiceoverCues,
  type ConfusingWordContrastProps,
} from "./content";
import { ComparisonScene } from "./scenes/ComparisonScene";
import { FirstMeaningScene } from "./scenes/FirstMeaningScene";
import { FirstTestScene } from "./scenes/FirstTestScene";
import { HookScene } from "./scenes/HookScene";
import { SecondMeaningScene } from "./scenes/SecondMeaningScene";
import { SecondTestScene } from "./scenes/SecondTestScene";
import { SimilarityScene } from "./scenes/SimilarityScene";
import { TakeawayScene } from "./scenes/TakeawayScene";
import { SafeAreaOverlay } from "../recognition-recall/components/EditorialSystem";

const VoiceoverCue: React.FC<{
  file: string;
  from: number;
  trimBefore: number;
  trimAfter: number;
  name: string;
}> = ({ file, from, trimBefore, trimAfter, name }) => (
  <Sequence
    from={from}
    durationInFrames={trimAfter - trimBefore}
    name={name}
    layout="none"
  >
    <Audio
      src={staticFile(file)}
      trimBefore={trimBefore}
      trimAfter={trimAfter}
      playbackRate={1}
      volume={1}
    />
  </Sequence>
);

export const EconomicEconomicalVideo: React.FC<ConfusingWordContrastProps> = (
  props,
) => (
  <AbsoluteFill style={{ backgroundColor: colors.canvas }}>
    <Series>
      <Series.Sequence
        durationInFrames={confusingWordDurations.hook}
        name="01 Hook: words align"
      >
        <HookScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={confusingWordDurations.similarity}
        name="02 Same root, different meaning"
      >
        <SimilarityScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={confusingWordDurations.firstTest}
        name="03 Test economic in context"
      >
        <FirstTestScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={confusingWordDurations.firstMeaning}
        name="04 Economic means the economy"
      >
        <FirstMeaningScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={confusingWordDurations.secondTest}
        name="05 Test economical in context"
      >
        <SecondTestScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={confusingWordDurations.secondMeaning}
        name="06 Economical means efficient"
      >
        <SecondMeaningScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={confusingWordDurations.comparison}
        name="07 Final comparison"
      >
        <ComparisonScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={confusingWordDurations.takeaway}
        name="08 Final takeaway"
      >
        <TakeawayScene {...props} />
      </Series.Sequence>
    </Series>

    <Audio
      name="Restrained confusing-word sound design"
      src={staticFile("audio/economic-economical-sound-design.wav")}
      volume={0.18}
    />
    <VoiceoverCue
      file={props.voiceoverFile}
      {...confusingWordVoiceoverCues.opening}
      name="Jessica: hook through economic meaning"
    />
    <VoiceoverCue
      file={props.voiceoverFile}
      {...confusingWordVoiceoverCues.economical}
      name="Jessica: economical meaning"
    />
    <VoiceoverCue
      file={props.voiceoverFile}
      {...confusingWordVoiceoverCues.comparison}
      name="Jessica: final contrast"
    />
    <SafeAreaOverlay show={props.showSafeArea} />
  </AbsoluteFill>
);
