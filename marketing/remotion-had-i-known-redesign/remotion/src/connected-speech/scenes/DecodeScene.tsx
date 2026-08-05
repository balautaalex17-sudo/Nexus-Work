import { Interactive, useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { DesignedWaveform } from "../components/DesignedWaveform";
import { WordCompressionRail } from "../components/SpokenWrittenTransform";

type DecodeSceneProps = {
  readonly audioFile: string;
  readonly grammarFirst: string;
  readonly grammarSecond: string;
  readonly contraction: string;
  readonly followingWord: string;
};

export const DecodeScene: React.FC<DecodeSceneProps> = ({
  audioFile,
  grammarFirst,
  grammarSecond,
  contraction,
  followingWord,
}) => {
  const frame = useCurrentFrame();
  const heard = editorialProgress(frame, 0, 6);
  const heardExit = editorialProgress(frame, 15, 22);
  const label = editorialProgress(frame, 38, 47);
  const exit = editorialProgress(frame, 50, 54);

  return (
    <Interactive.Div
      name="Replay and decode connected speech"
      style={{ position: "absolute", inset: 0, opacity: 1 - exit }}
    >
      <Interactive.Div
        name="Isolated heard phrase"
        style={{
          position: "absolute",
          left: 220,
          top: 486,
          width: 640,
          color: colors.ink,
          fontFamily: SANS,
          fontSize: 66,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: -1.4,
          textAlign: "center",
          opacity: heard * (1 - heardExit),
          translate: `0px ${(1 - heard) * 10}px`,
        }}
      >
        SHOULD&rsquo;VE <span style={{ color: colors.greenHover }}>TOLD</span>
      </Interactive.Div>

      <Interactive.Div
        name="Close target waveform"
        style={{
          position: "absolute",
          left: 220,
          top: 600,
          width: 640,
          opacity: 1 - heardExit * 0.45,
        }}
      >
        <DesignedWaveform
          audioFile={audioFile}
          frame={frame}
          activeStartFrame={4}
          width={640}
          height={124}
          accent="forest"
        />
      </Interactive.Div>

      <WordCompressionRail
        frame={frame}
        first={grammarFirst}
        second={grammarSecond}
        contraction={contraction}
        following={followingWord}
      />

      <Interactive.Div
        name="Connected speech label"
        style={{
          position: "absolute",
          left: 220,
          top: 1050,
          width: 640,
          color: colors.greenHover,
          fontFamily: SANS,
          fontSize: 22,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 4.3,
          textAlign: "center",
          opacity: label,
        }}
      >
        CONNECTED SPEECH
      </Interactive.Div>
    </Interactive.Div>
  );
};
