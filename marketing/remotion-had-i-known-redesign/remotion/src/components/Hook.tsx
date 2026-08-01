import {
  CanvasImage,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { HAND, SANS } from "../fonts";
import { colors } from "../theme";

type HookProps = {
  level: string;
  hook: string;
};

export const Hook: React.FC<HookProps> = ({ level, hook }) => {
  const frame = useCurrentFrame();
  const opening = interpolate(frame, [0, 49, 61], [1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const loop = interpolate(frame, [420, 438], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const opacity = Math.max(opening, loop);

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 366,
          left: 154,
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "8px 16px 8px 11px",
          backgroundColor: "rgba(253,252,248,0.94)",
          boxShadow: "0 8px 18px rgba(44,44,36,0.10)",
          clipPath: "polygon(1% 4%, 100% 0, 98.5% 94%, 0 100%)",
          rotate: "-1deg",
          opacity,
        }}
      >
        <CanvasImage
          src={staticFile("brand/nexas-emblem.png")}
          style={{ width: 34, height: 34 }}
        />
        <div
          style={{
            color: colors.greenDark,
            fontFamily: SANS,
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: 2.4,
          }}
        >
          NEXAS WORK · MISTAKE FILE 07
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 434,
          left: 138,
          width: 804,
          minHeight: 126,
          display: "flex",
          alignItems: "center",
          padding: "18px 30px 15px",
          backgroundColor: colors.ink,
          clipPath: "polygon(0.5% 8%, 99% 0, 97.5% 91%, 1.5% 100%)",
          color: colors.paper,
          fontFamily: SANS,
          fontSize: 64,
          fontWeight: 900,
          lineHeight: 0.98,
          letterSpacing: -1.5,
          opacity,
        }}
      >
        {hook}
      </div>

      <div
        style={{
          position: "absolute",
          top: 568,
          left: 584,
          width: 340,
          color: colors.clay,
          fontFamily: HAND,
          fontSize: 34,
          fontWeight: 700,
          lineHeight: 1.02,
          rotate: "-2.5deg",
          opacity,
        }}
      >
        the answer that sounded right ↓
      </div>

      <div
        style={{
          position: "absolute",
          top: 347,
          left: 724,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 17,
          fontWeight: 800,
          letterSpacing: 2.2,
          opacity,
        }}
      >
        {level}
      </div>
    </>
  );
};
