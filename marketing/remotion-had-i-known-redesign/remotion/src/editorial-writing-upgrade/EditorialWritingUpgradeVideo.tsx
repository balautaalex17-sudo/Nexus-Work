import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import type { EditorialWritingUpgradeProps } from "./content";
import { PaperBackground } from "./components/PaperBackground";
import { SafeAreaOverlay } from "./components/EditorialElements";
import { FinalRevealScene } from "./scenes/FinalRevealScene";
import { HookScene } from "./scenes/HookScene";
import { PreciseVerbScene } from "./scenes/PreciseVerbScene";
import { PreciseWordsScene } from "./scenes/PreciseWordsScene";
import { RemoveFillerScene } from "./scenes/RemoveFillerScene";
import { TakeawayScene } from "./scenes/TakeawayScene";
import { WeakSentenceScene } from "./scenes/WeakSentenceScene";

const voiceoverSections = [
  { name: "Hook narration", from: 0, trimBefore: 0, trimAfter: 54 },
  { name: "Remove filler narration", from: 90, trimBefore: 56, trimAfter: 79 },
  { name: "Precise word narration", from: 129, trimBefore: 79, trimAfter: 117 },
  { name: "Precise verb narration", from: 174, trimBefore: 118, trimAfter: 176 },
  { name: "Final sentence narration", from: 232, trimBefore: 176, trimAfter: 231 },
] as const;

export const EditorialWritingUpgradeVideo: React.FC<
  EditorialWritingUpgradeProps
> = (props) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <PaperBackground />

    <Sequence
      name="Scene 1 - Immediate hook"
      durationInFrames={36}
      premountFor={15}
    >
      <HookScene />
    </Sequence>
    <Sequence
      name="Scene 2 - Weak sentence"
      from={36}
      durationInFrames={54}
      premountFor={15}
    >
      <WeakSentenceScene {...props} />
    </Sequence>
    <Sequence
      name="Scene 3 - Remove filler"
      from={90}
      durationInFrames={39}
      premountFor={15}
    >
      <RemoveFillerScene {...props} />
    </Sequence>
    <Sequence
      name="Scene 4 - Replace vague wording"
      from={129}
      durationInFrames={45}
      premountFor={15}
    >
      <PreciseWordsScene {...props} />
    </Sequence>
    <Sequence
      name="Scene 5 - Upgrade the verb"
      from={174}
      durationInFrames={36}
      premountFor={15}
    >
      <PreciseVerbScene {...props} />
    </Sequence>
    <Sequence
      name="Scene 6 - Before and after"
      from={210}
      durationInFrames={48}
      premountFor={15}
    >
      <FinalRevealScene {...props} />
    </Sequence>
    <Sequence
      name="Scene 7 - Takeaway"
      from={258}
      durationInFrames={36}
      premountFor={15}
    >
      <TakeawayScene />
    </Sequence>

    <Audio
      name="Restrained editorial sound design"
      src={staticFile("audio/writing-upgrade-sound-design.wav")}
      volume={1.4}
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
          name="Natural Eliza narration"
          src={staticFile("audio/writing-upgrade-eliza-voiceover.mp3")}
          trimBefore={trimBefore}
          trimAfter={trimAfter}
          volume={1.12}
        />
      </Sequence>
    ))}

    {props.showSafeArea ? <SafeAreaOverlay /> : null}
  </AbsoluteFill>
);

export const EditorialWritingUpgradeThumbnail: React.FC = () => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <PaperBackground />
    <HookScene thumbnailMode />
  </AbsoluteFill>
);
