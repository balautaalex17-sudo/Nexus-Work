import {
  useWindowedAudioData,
  visualizeAudioWaveform,
} from "@remotion/media-utils";
import { staticFile, useVideoConfig } from "remotion";
import { colors } from "../../theme";

type DesignedWaveformProps = {
  readonly audioFile: string;
  readonly frame: number;
  readonly activeStartFrame?: number;
  readonly mode?: "anticipation" | "audio";
  readonly width?: number;
  readonly height?: number;
  readonly opacity?: number;
  readonly accent?: "sage" | "forest";
};

export const DesignedWaveform: React.FC<DesignedWaveformProps> = ({
  audioFile,
  frame,
  activeStartFrame = 0,
  mode = "audio",
  width = 640,
  height = 150,
  opacity = 1,
  accent = "sage",
}) => {
  const { fps } = useVideoConfig();
  const audioFrame = Math.max(0, frame - activeStartFrame);
  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    src: staticFile(audioFile),
    frame: audioFrame,
    fps,
    windowInSeconds: 1.4,
  });

  const audioSamples = audioData
    ? visualizeAudioWaveform({
        fps,
        frame: audioFrame,
        audioData,
        numberOfSamples: 64,
        windowInSeconds: 0.42,
        dataOffsetInSeconds,
      })
    : null;

  const samples = Array.from({ length: 32 }, (_, index) => {
    if (mode === "audio" && audioSamples) {
      const first = Math.abs(audioSamples[index * 2] ?? 0);
      const second = Math.abs(audioSamples[index * 2 + 1] ?? 0);
      return Math.min(1, Math.max(first, second) * 2.8);
    }

    const travelling = Math.sin(index * 0.73 + frame * 0.24);
    const envelope = 0.42 + Math.sin(index * 0.29 - frame * 0.08) * 0.16;
    return Math.max(0.08, Math.abs(travelling) * envelope);
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "block", overflow: "visible", opacity }}
    >
      <line
        x1="0"
        x2={width}
        y1={height / 2}
        y2={height / 2}
        stroke={colors.line}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.72"
      />
      {samples.map((sample, index) => {
        const x = 7 + (index / 31) * (width - 14);
        const segmentHeight = 10 + sample * (height * 0.54);
        const centerDistance = Math.abs(index - 15.5) / 15.5;
        const centralAccent = 1 - Math.min(1, centerDistance * 1.7);

        return (
          <line
            key={index}
            x1={x}
            x2={x}
            y1={height / 2 - segmentHeight / 2}
            y2={height / 2 + segmentHeight / 2}
            stroke={
              centralAccent > 0.48
                ? accent === "forest"
                  ? colors.greenHover
                  : colors.green
                : colors.inkSoft
            }
            strokeWidth={centralAccent > 0.48 ? 8 : 6}
            strokeLinecap="round"
            opacity={0.34 + centralAccent * 0.56}
          />
        );
      })}
    </svg>
  );
};
