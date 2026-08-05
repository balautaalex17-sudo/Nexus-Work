import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import type { ConnectedSpeechProps } from "./content";
import { PaperBackground } from "../editorial-writing-upgrade/components/PaperBackground";
import { SafeAreaOverlay } from "../editorial-writing-upgrade/components/EditorialElements";
import { ChoiceScene } from "./scenes/ChoiceScene";
import { DecodeScene } from "./scenes/DecodeScene";
import { FirstListenScene } from "./scenes/FirstListenScene";
import { HookScene } from "./scenes/HookScene";
import { PrincipleScene } from "./scenes/PrincipleScene";
import { RevealScene } from "./scenes/RevealScene";
import { TakeawayScene } from "./scenes/TakeawayScene";

export const ConnectedSpeechVideo: React.FC<ConnectedSpeechProps> = (props) => (
  <AbsoluteFill
    name="Nexas Work connected speech listening challenge"
    style={{ overflow: "hidden" }}
  >
    <PaperBackground />

    <Sequence
      name="Scene 1 - Immediate listening hook"
      durationInFrames={30}
      premountFor={15}
    >
      <HookScene audioFile={props.fullAudioFile} />
    </Sequence>
    <Sequence
      name="Scene 2 - First audio attempt"
      from={30}
      durationInFrames={45}
      premountFor={15}
    >
      <FirstListenScene
        audioFile={props.fullAudioFile}
        fragments={props.fragments}
      />
    </Sequence>
    <Sequence
      name="Scene 3 - Choose the transcript"
      from={75}
      durationInFrames={57}
      premountFor={15}
    >
      <ChoiceScene
        optionALead={props.optionALead}
        optionAFocus={props.optionAFocus}
        optionATail={props.optionATail}
        optionBLead={props.optionBLead}
        optionBFocus={props.optionBFocus}
        optionBTail={props.optionBTail}
      />
    </Sequence>
    <Sequence
      name="Scene 4 - Replay and decode"
      from={132}
      durationInFrames={54}
      premountFor={15}
    >
      <DecodeScene
        audioFile={props.targetAudioFile}
        grammarFirst={props.grammarFirst}
        grammarSecond={props.grammarSecond}
        contraction={props.contraction}
        followingWord={props.followingWord}
      />
    </Sequence>
    <Sequence
      name="Scene 5 - Correct interpretation"
      from={186}
      durationInFrames={39}
      premountFor={15}
    >
      <RevealScene
        writtenSentence={props.writtenSentence}
        spokenSentence={props.spokenSentence}
        grammarFirst={props.grammarFirst}
        grammarSecond={props.grammarSecond}
        contraction={props.contraction}
        followingWord={props.followingWord}
      />
    </Sequence>
    <Sequence
      name="Scene 6 - Listening principle"
      from={225}
      durationInFrames={45}
      premountFor={15}
    >
      <PrincipleScene />
    </Sequence>
    <Sequence
      name="Scene 7 - Final takeaway"
      from={270}
      durationInFrames={30}
      premountFor={15}
    >
      <TakeawayScene />
    </Sequence>

    <Sequence
      name="Natural full phrase"
      from={30}
      durationInFrames={42}
      layout="none"
    >
      <Audio
        name="Jessica saying the complete connected phrase"
        src={staticFile(props.fullAudioFile)}
        volume={1.05}
      />
    </Sequence>
    <Sequence
      name="Isolated connected phrase replay"
      from={136}
      durationInFrames={18}
      layout="none"
    >
      <Audio
        name="The same take trimmed to should've told"
        src={staticFile(props.targetAudioFile)}
        volume={1.08}
      />
    </Sequence>
    <Sequence
      name="Voice-over - Listening cue"
      from={5}
      durationInFrames={25}
      layout="none"
    >
      <Audio
        name="Jessica asking Ready"
        src={staticFile(props.voiceoverAudioFiles.listen)}
        volume={1}
      />
    </Sequence>
    <Sequence
      name="Voice-over - Choice cue"
      from={80}
      durationInFrames={45}
      layout="none"
    >
      <Audio
        name="Jessica asking A or B"
        src={staticFile(props.voiceoverAudioFiles.choice)}
        volume={1}
      />
    </Sequence>
    <Sequence
      name="Voice-over - Decode cue"
      from={156}
      durationInFrames={30}
      layout="none"
    >
      <Audio
        name="Jessica asking Hear it"
        src={staticFile(props.voiceoverAudioFiles.decode)}
        volume={1}
      />
    </Sequence>
    <Sequence
      name="Voice-over - Answer explanation"
      from={186}
      durationInFrames={84}
      layout="none"
    >
      <Audio
        name="Jessica explaining the connected form"
        src={staticFile(props.voiceoverAudioFiles.explanation)}
        volume={1}
      />
    </Sequence>
    <Audio
      name="Restrained connected speech sound design"
      src={staticFile("audio/connected-speech-sound-design.wav")}
      volume={0.32}
    />

    {props.showSafeArea ? <SafeAreaOverlay /> : null}
  </AbsoluteFill>
);

export const ConnectedSpeechThumbnail: React.FC = () => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <PaperBackground />
    <HookScene
      audioFile="audio/connected-speech-jessica-full.mp3"
      thumbnailMode
    />
  </AbsoluteFill>
);
