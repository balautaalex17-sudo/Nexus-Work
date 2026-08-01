import { interpolate, useCurrentFrame } from "remotion";
import { editorialProgress } from "../animation";
import { SERIF } from "../fonts";
import { colors, layout } from "../theme";

export const LoopTransition: React.FC = () => {
  const frame = useCurrentFrame();
  const openingOpacity = interpolate(frame, [0, 4, 18], [1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const targetOpacity = interpolate(frame, [139, 150], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const loop = editorialProgress(frame, 282, 299);
  const isOpening = frame < 139;
  const isLooping = frame >= 282;
  const x = isOpening
    ? 540
    : isLooping
      ? interpolate(loop, [0, 1], [340, 540])
      : 340;
  const y = isOpening
    ? 230
    : isLooping
      ? interpolate(loop, [0, 1], [layout.clauseY, 230])
      : layout.clauseY;
  const fontSize = isOpening
    ? 152
    : isLooping
      ? interpolate(loop, [0, 1], [70, 152])
      : 70;
  const opacity = isOpening ? openingOpacity : targetOpacity;
  const token = isOpening || frame >= 298 ? "IF" : "If";

  return (
    <div
      style={{
        position: "absolute",
        top: y,
        left: x,
        color: colors.orange,
        fontFamily: SERIF,
        fontSize,
        fontWeight: 700,
        lineHeight: 1,
        translate: "-50% -50%",
        opacity,
      }}
    >
      {token}
    </div>
  );
};
