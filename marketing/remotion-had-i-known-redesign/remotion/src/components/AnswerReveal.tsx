import { Underline } from "@remotion/rough-notation";
import {
  Easing,
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { HAND, SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type AnswerRevealProps = {
  answer: string;
  correctLabel: string;
};

export const AnswerReveal: React.FC<AnswerRevealProps> = ({
  answer,
  correctLabel,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = interpolate(frame, [44, 58], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const move = spring({
    frame: Math.max(0, frame - 151),
    fps,
    durationInFrames: 24,
    config: { damping: 24, stiffness: 145, mass: 0.72 },
  });
  const exit = interpolate(frame, [187, 199], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stamp = spring({
    frame: Math.max(0, frame - 144),
    fps,
    durationInFrames: 12,
    config: { damping: 17, stiffness: 230, mass: 0.5 },
  });
  const revealOpacity = interpolate(frame, [154, 162, 187, 196], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: interpolate(move, [0, 1], [1082, 804]),
          left: interpolate(move, [0, 1], [580, 452]),
          color: interpolateColors(
            move,
            [0, 1],
            [colors.ink, colors.greenDark],
          ),
          fontFamily: SERIF,
          fontSize: interpolate(move, [0, 1], [43, 50]),
          fontWeight: 700,
          lineHeight: 1,
          whiteSpace: "nowrap",
          opacity: entrance * exit,
          translate: "-50% 0",
        }}
      >
        <Underline
          color={colors.green}
          progress={interpolate(frame, [164, 177], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
          strokeWidth={4}
        >
          <span>{answer}</span>
        </Underline>
      </div>

      <div
        style={{
          position: "absolute",
          top: 880,
          right: 154,
          width: 156,
          height: 92,
          display: "grid",
          placeItems: "center",
          border: `6px double ${colors.red}`,
          borderRadius: 10,
          color: colors.red,
          fontFamily: SANS,
          fontSize: 44,
          fontWeight: 900,
          letterSpacing: 1,
          rotate: "-8deg",
          scale: stamp,
          opacity: interpolate(frame, [144, 149, 185, 196], [0, 1, 1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          backgroundColor: "rgba(253,252,248,0.7)",
        }}
      >
        0 / 1
      </div>

      <div
        style={{
          position: "absolute",
          top: 906,
          left: 156,
          color: colors.red,
          fontFamily: HAND,
          fontSize: 38,
          fontWeight: 700,
          lineHeight: 1,
          rotate: "-3deg",
          opacity: revealOpacity,
        }}
      >
        I picked A. Wrong tense.
      </div>

      <div
        style={{
          position: "absolute",
          top: 878,
          left: 216,
          color: colors.greenDark,
          fontFamily: SANS,
          fontSize: 20,
          fontWeight: 900,
          letterSpacing: 3,
          opacity: revealOpacity,
        }}
      >
        {correctLabel} · CORRECT
      </div>
    </>
  );
};
