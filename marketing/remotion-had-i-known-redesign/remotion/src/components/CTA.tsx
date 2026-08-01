import { CanvasImage, interpolate, staticFile, useCurrentFrame } from "remotion";
import { editorialProgress } from "../animation";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

export const CTA: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = editorialProgress(frame, 216, 230);
  const exit = interpolate(frame, [276, 282], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = enter * exit;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity,
        translate: `0 ${28 * (1 - enter)}px`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 1250,
          left: 0,
          width: "100%",
          color: colors.orange,
          fontFamily: SANS,
          fontSize: 26,
          fontWeight: 800,
          letterSpacing: 5,
          textAlign: "center",
        }}
      >
        SAVE THIS RULE
      </div>
      <div
        style={{
          position: "absolute",
          top: 1302,
          left: 120,
          width: 840,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 52,
          fontWeight: 600,
          lineHeight: 1.08,
          textAlign: "center",
        }}
      >
        for C1 transformations.
      </div>
      <div
        style={{
          position: "absolute",
          top: 1413,
          left: 250,
          width: 580,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 15,
          color: colors.greenMuted,
          fontFamily: SANS,
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 0.4,
        }}
      >
        <CanvasImage
          src={staticFile("brand/nexas-emblem.png")}
          style={{ width: 34, height: 34 }}
        />
        Practice more with Nexas Work.
      </div>
    </div>
  );
};
