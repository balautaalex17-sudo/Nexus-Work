import { Audio } from "@remotion/media";
import { AbsoluteFill, Series, staticFile } from "remotion";
import { colors } from "../theme";
import {
  recognitionRecallDurations,
  type RecognitionRecallProps,
} from "./content";
import { SafeAreaOverlay } from "./components/EditorialSystem";
import { ContextScene } from "./scenes/ContextScene";
import { DistinctionScene } from "./scenes/DistinctionScene";
import { ExposureScene } from "./scenes/ExposureScene";
import { HookScene } from "./scenes/HookScene";
import { RecallFailureScene } from "./scenes/RecallFailureScene";
import { RecognitionScene } from "./scenes/RecognitionScene";
import { RetrievalScene } from "./scenes/RetrievalScene";
import { TakeawayScene } from "./scenes/TakeawayScene";

export const RecognitionRecallVideo: React.FC<RecognitionRecallProps> = (
  props,
) => (
  <AbsoluteFill style={{ backgroundColor: colors.canvas }}>
    <Series>
      <Series.Sequence
        durationInFrames={recognitionRecallDurations.hook}
        name="01 Hook: learned but inaccessible"
      >
        <HookScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={recognitionRecallDurations.exposure}
        name="02 First exposure: word and meaning"
      >
        <ExposureScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={recognitionRecallDurations.recognition}
        name="03 Recognition: visible answer"
      >
        <RecognitionScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={recognitionRecallDurations.failure}
        name="04 Recall: path fails"
      >
        <RecallFailureScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={recognitionRecallDurations.distinction}
        name="05 Recognition is not recall"
      >
        <DistinctionScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={recognitionRecallDurations.retrieval}
        name="06 Active retrieval: path completes"
      >
        <RetrievalScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={recognitionRecallDurations.context}
        name="07 Second context: path branches"
      >
        <ContextScene {...props} />
      </Series.Sequence>
      <Series.Sequence
        durationInFrames={recognitionRecallDurations.takeaway}
        name="08 Final takeaway"
      >
        <TakeawayScene word={props.word} />
      </Series.Sequence>
    </Series>

    <Audio
      name="Recognition and recall paper archive sound design"
      src={staticFile("audio/recognition-recall-sound-design.wav")}
      volume={0.72}
    />
    <SafeAreaOverlay show={props.showSafeArea} />
  </AbsoluteFill>
);
