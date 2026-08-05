import { Interactive, useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";
import { DesignedWaveform } from "../components/DesignedWaveform";

type HookSceneProps = {
  readonly audioFile: string;
  readonly thumbnailMode?: boolean;
};

export const HookScene: React.FC<HookSceneProps> = ({
  audioFile,
  thumbnailMode = false,
}) => {
  const frame = useCurrentFrame();
  const settle = thumbnailMode ? 1 : editorialProgress(frame, 0, 7);
  const waveform = thumbnailMode ? 1 : editorialProgress(frame, 2, 8);
  const label = thumbnailMode ? 1 : editorialProgress(frame, 7, 13);
  const exit = thumbnailMode ? 0 : editorialProgress(frame, 25, 30);

  return (
    <Interactive.Div
      name="Immediate listening challenge hook"
      style={{ position: "absolute", inset: 0, opacity: 1 - exit }}
    >
      <Interactive.Div
        name="What did she actually say headline"
        style={{
          position: "absolute",
          left: 220,
          top: 510,
          width: 640,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 79,
          lineHeight: 0.98,
          fontWeight: 700,
          letterSpacing: -3.2,
          textAlign: "center",
          opacity: 0.9 + settle * 0.1,
          translate: `0px ${(1 - settle) * 9}px`,
        }}
      >
        <span style={{ display: "block" }}>WHAT DID SHE</span>
        <span style={{ display: "block" }}>ACTUALLY SAY?</span>
      </Interactive.Div>

      <Interactive.Div
        name="Hook waveform"
        style={{
          position: "absolute",
          left: 220,
          top: 790,
          width: 640,
          opacity: waveform,
        }}
      >
        <DesignedWaveform
          audioFile={audioFile}
          frame={thumbnailMode ? 12 : frame}
          mode="anticipation"
          width={640}
          height={132}
        />
      </Interactive.Div>

      <Interactive.Div
        name="Listen once instruction"
        style={{
          position: "absolute",
          left: 220,
          top: 986,
          width: 640,
          color: colors.greenHover,
          fontFamily: SANS,
          fontSize: 24,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 4.2,
          textAlign: "center",
          opacity: label,
        }}
      >
        LISTEN ONCE
      </Interactive.Div>
    </Interactive.Div>
  );
};
