import {
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

export const AnswerReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({
    frame: Math.max(0, frame - 36),
    fps,
    durationInFrames: 12,
    config: { damping: 23, stiffness: 180, mass: 0.65 },
  });
  const movement = spring({
    frame: Math.max(0, frame - 94),
    fps,
    durationInFrames: 18,
    config: { damping: 24, stiffness: 150, mass: 0.72 },
  });
  const exitOpacity = interpolate(frame, [132, 142], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const x = interpolate(movement, [0, 1], [540, 430]);
  const y = interpolate(movement, [0, 1], [1035, 700]);
  const fontSize = interpolate(movement, [0, 1], [50, 52]);
  const fontWeight = interpolate(movement, [0, 1], [500, 700]);
  const phraseColor = interpolateColors(
    movement,
    [0, 1],
    [colors.ink, colors.green],
  );
  const proofOpacity =
    interpolate(frame, [109, 117], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) * exitOpacity;
  const underline = interpolate(frame, [107, 117], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: y,
          left: x,
          color: phraseColor,
          fontFamily: SERIF,
          fontSize,
          fontWeight,
          lineHeight: 1,
          translate: "-50% -50%",
          whiteSpace: "nowrap",
          opacity: entrance * exitOpacity,
        }}
      >
        would have studied
      </div>

      <div
        style={{
          position: "absolute",
          top: 744,
          left: 188,
          width: 485 * underline,
          height: 5,
          borderRadius: 20,
          backgroundColor: colors.orange,
          opacity: proofOpacity,
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 822,
          left: 0,
          width: "100%",
          color: colors.green,
          fontFamily: SANS,
          fontSize: 23,
          fontWeight: 800,
          letterSpacing: 4,
          textAlign: "center",
          opacity: proofOpacity,
        }}
      >
        B · CORRECT
      </div>

      <div
        style={{
          position: "absolute",
          top: 875,
          left: 0,
          width: "100%",
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 42,
          fontWeight: 500,
          textAlign: "center",
          opacity: proofOpacity,
        }}
      >
        Did you choose B?
      </div>
    </>
  );
};
