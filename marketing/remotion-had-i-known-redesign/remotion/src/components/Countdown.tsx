import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SANS } from "../fonts";
import { colors } from "../theme";

export const Countdown: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const opacity = interpolate(frame, [46, 50, 87, 92], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const remaining = interpolate(frame, [48, 90], [520, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const number = frame < 69 ? "2" : "1";
  const numberStart = frame < 69 ? 48 : 69;
  const numberScale = spring({
    frame: Math.max(0, frame - numberStart),
    fps,
    durationInFrames: 9,
    config: { damping: 20, stiffness: 210, mass: 0.55 },
  });

  return (
    <div style={{ opacity }}>
      <div
        style={{
          position: "absolute",
          top: 1372,
          left: 280,
          width: 520,
          height: 3,
          backgroundColor: colors.rule,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 1371,
          left: 280,
          width: remaining,
          height: 5,
          borderRadius: 20,
          backgroundColor: colors.orange,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 1426,
          left: 280,
          color: colors.greenMuted,
          fontFamily: SANS,
          fontSize: 23,
          fontWeight: 800,
          letterSpacing: 4.2,
        }}
      >
        CHOOSE
      </div>
      <div
        style={{
          position: "absolute",
          top: 1406,
          left: 746,
          width: 54,
          color: colors.ink,
          fontFamily: SANS,
          fontSize: 42,
          fontWeight: 800,
          textAlign: "right",
          scale: numberScale,
        }}
      >
        {number}
      </div>
    </div>
  );
};
