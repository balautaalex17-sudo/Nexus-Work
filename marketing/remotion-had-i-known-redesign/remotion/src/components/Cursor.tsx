import { Easing, interpolate, useCurrentFrame } from "remotion";
import { colors } from "../theme";

const ease = Easing.bezier(0.22, 1, 0.36, 1);

const Pointer: React.FC<{ x: number; y: number; opacity: number }> = ({ x, y, opacity }) => (
  <svg
    viewBox="0 0 42 50"
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: 42,
      height: 50,
      opacity,
      filter: "drop-shadow(0 4px 4px rgba(44,44,36,0.2))",
    }}
  >
    <path
      d="M4 3 L37 30 L23 32 L29 46 L20 49 L14 35 L4 44 Z"
      fill={colors.white}
      stroke={colors.ink}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  </svg>
);

const ClickRing: React.FC<{ frame: number; at: number; x: number; y: number }> = ({
  frame,
  at,
  x,
  y,
}) => {
  const progress = interpolate(frame, [at, at + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const visible = frame >= at && frame <= at + 10;
  if (!visible) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: x - 18 - progress * 18,
        top: y - 18 - progress * 18,
        width: 36 + progress * 36,
        height: 36 + progress * 36,
        border: `3px solid ${colors.green}`,
        borderRadius: "50%",
        opacity: 1 - progress,
      }}
    />
  );
};

export const Cursor: React.FC = () => {
  const frame = useCurrentFrame();

  const firstOpacity = interpolate(frame, [72, 78, 108, 114], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const firstX = interpolate(frame, [76, 102], [930, 724], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });
  const firstY = interpolate(frame, [76, 102], [1030, 724], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

  const secondOpacity = interpolate(frame, [232, 240, 261, 269], [0, 1, 1, 0.65], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const secondX = interpolate(frame, [236, 255], [850, 425], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });
  const secondY = interpolate(frame, [236, 255], [1210, 610], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

  return (
    <>
      <Pointer x={firstX} y={firstY} opacity={firstOpacity} />
      <ClickRing frame={frame} at={102} x={744} y={744} />
      <Pointer x={secondX} y={secondY} opacity={secondOpacity} />
      <ClickRing frame={frame} at={255} x={445} y={630} />
    </>
  );
};
