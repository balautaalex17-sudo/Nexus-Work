import { Easing, interpolate, useCurrentFrame } from "remotion";
import { HAND, SANS } from "../fonts";
import { colors } from "../theme";

export const Countdown: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [52, 61, 136, 145], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ opacity }}>
      <div
        style={{
          position: "absolute",
          top: 1286,
          left: 154,
          width: 772,
          height: 3,
          backgroundColor: colors.rule,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 1284,
          left: 154,
          width: interpolate(frame, [58, 140], [772, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.linear,
          }),
          height: 6,
          borderRadius: 999,
          backgroundColor: colors.clay,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 1310,
          left: 158,
          color: colors.greenDark,
          fontFamily: SANS,
          fontSize: 20,
          fontWeight: 900,
          letterSpacing: 3.2,
        }}
      >
        YOUR PICK?
      </div>
      <div
        style={{
          position: "absolute",
          top: 1298,
          right: 154,
          color: colors.clay,
          fontFamily: HAND,
          fontSize: 31,
          fontWeight: 700,
          rotate: "2deg",
        }}
      >
        don’t overthink it
      </div>
    </div>
  );
};
