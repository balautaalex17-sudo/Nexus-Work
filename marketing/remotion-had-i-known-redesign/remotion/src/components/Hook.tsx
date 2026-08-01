import { interpolate, useCurrentFrame } from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const openingOpacity = interpolate(frame, [0, 28, 36], [1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const loopOpacity = interpolate(frame, [291, 299], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = Math.max(openingOpacity, loopOpacity);
  const strikeProgress = interpolate(frame, [3, 11], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const strikeOpacity = interpolate(frame, [2, 11, 17], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 118,
          left: 0,
          width: "100%",
          color: colors.greenMuted,
          fontFamily: SANS,
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 5.2,
          textAlign: "center",
          opacity,
        }}
      >
        C1 TRANSFORMATION
      </div>

      <div
        style={{
          position: "absolute",
          top: 350,
          left: 80,
          width: 920,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 84,
          fontWeight: 650,
          lineHeight: 1,
          textAlign: "center",
          opacity,
        }}
      >
        <span style={{ color: colors.orange }}>NO “IF”.</span> WHICH ANSWER?
      </div>

      <div
        style={{
          position: "absolute",
          top: 231,
          left: 444,
          width: 192 * strikeProgress,
          height: 9,
          borderRadius: 20,
          backgroundColor: colors.orange,
          rotate: "-7deg",
          opacity: strikeOpacity,
          transformOrigin: "left center",
        }}
      />
    </>
  );
};
