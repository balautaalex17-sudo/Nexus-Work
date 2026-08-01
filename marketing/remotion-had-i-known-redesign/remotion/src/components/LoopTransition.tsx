import { Easing, interpolate, useCurrentFrame } from "remotion";
import { colors } from "../theme";

export const LoopTransition: React.FC = () => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [416, 440], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: interpolate(progress, [0, 1], [1365, 584]),
          left: interpolate(progress, [0, 1], [256, 156]),
          width: interpolate(progress, [0, 1], [568, 246]),
          height: interpolate(progress, [0, 1], [5, 8]),
          borderRadius: 999,
          backgroundColor: progress < 0.55 ? colors.green : colors.red,
          opacity: interpolate(frame, [416, 421, 437, 440], [0, 1, 1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          rotate: interpolate(progress, [0, 1], ["0deg", "-3deg"]),
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: colors.paper,
          opacity: interpolate(frame, [418, 428, 440], [0, 0.08, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          pointerEvents: "none",
        }}
      />
    </>
  );
};
