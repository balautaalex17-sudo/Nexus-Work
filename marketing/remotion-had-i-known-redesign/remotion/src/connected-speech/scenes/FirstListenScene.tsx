import { Interactive, useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { colors } from "../../theme";
import { DesignedWaveform } from "../components/DesignedWaveform";
import { SoundFragments } from "../components/SoundFragments";

type FirstListenSceneProps = {
  readonly audioFile: string;
  readonly fragments: readonly [string, string, string, string, string];
};

export const FirstListenScene: React.FC<FirstListenSceneProps> = ({
  audioFile,
  fragments,
}) => {
  const frame = useCurrentFrame();
  const exit = editorialProgress(frame, 54, 60);

  return (
    <Interactive.Div
      name="First audio attempt without transcript"
      style={{ position: "absolute", inset: 0, opacity: 1 - exit }}
    >
      <SoundFragments fragments={fragments} frame={frame} />
      <Interactive.Div
        name="Live phrase waveform"
        style={{
          position: "absolute",
          left: 220,
          top: 892,
          width: 640,
        }}
      >
        <DesignedWaveform
          audioFile={audioFile}
          frame={frame}
          width={640}
          height={142}
          accent="forest"
        />
      </Interactive.Div>
      <Interactive.Div
        name="Compressed phrase focus rule"
        style={{
          position: "absolute",
          left: 310,
          top: 853,
          width: 112,
          height: 4,
          borderRadius: 999,
          backgroundColor: colors.green,
          opacity: editorialProgress(frame, 8, 15) * 0.72,
        }}
      />
    </Interactive.Div>
  );
};
