import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  Series,
  staticFile,
} from "remotion";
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

const voiceoverSections = [
  { name: "Hook narration", from: 8, trimBefore: 0, trimAfter: 88 },
  { name: "Definition narration", from: 114, trimBefore: 109, trimAfter: 164 },
  { name: "Recognition narration", from: 192, trimBefore: 180, trimAfter: 228 },
  { name: "Recall narration", from: 260, trimBefore: 250, trimAfter: 304 },
  { name: "Distinction narration", from: 334, trimBefore: 317, trimAfter: 374 },
  { name: "Retrieval setup narration", from: 408, trimBefore: 393, trimAfter: 423 },
  { name: "Unclear cue narration", from: 450, trimBefore: 438, trimAfter: 459 },
  { name: "Definite-answer cue narration", from: 486, trimBefore: 479, trimAfter: 527 },
  { name: "Equivocal-response cue narration", from: 548, trimBefore: 549, trimAfter: 592 },
  { name: "Use-it narration", from: 604, trimBefore: 609, trimAfter: 627 },
  { name: "Retrieve-it narration", from: 669, trimBefore: 644, trimAfter: 667 },
  { name: "Revisit-it narration", from: 708, trimBefore: 681, trimAfter: 706 },
] as const;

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
      volume={(frame) =>
        interpolate(frame, [0, 14, 754, 767], [0, 0.18, 0.18, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      }
    />
    {voiceoverSections.map(({ name, from, trimBefore, trimAfter }) => (
      <Sequence
        key={name}
        name={name}
        from={from}
        durationInFrames={trimAfter - trimBefore}
        layout="none"
      >
        <Audio
          name="Natural Jessica narration at 1.00x"
          src={staticFile("audio/recognition-recall-jessica-voiceover.mp3")}
          trimBefore={trimBefore}
          trimAfter={trimAfter}
          volume={1.18}
        />
      </Sequence>
    ))}
    <SafeAreaOverlay show={props.showSafeArea} />
  </AbsoluteFill>
);
