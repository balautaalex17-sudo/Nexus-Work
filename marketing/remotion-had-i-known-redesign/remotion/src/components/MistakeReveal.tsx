import { Easing, interpolate, useCurrentFrame } from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type MistakeRevealProps = {
  mistake: string;
};

export const MistakeReveal: React.FC<MistakeRevealProps> = ({ mistake }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [148, 160], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const exit = interpolate(frame, [196, 210], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.7, 0, 0.84, 0),
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 742,
        left: 48,
        width: 868,
        minHeight: 248,
        overflow: "hidden",
        padding: "30px 34px 32px",
        border: `1px solid ${colors.lineDark}`,
        borderRadius: 22,
        backgroundColor: colors.canvasRaised,
        boxShadow: "0 28px 72px rgba(17,21,15,0.3)",
        color: colors.white,
        opacity: enter * exit,
        translate: `${interpolate(enter, [0, 1], [0, 0])}px ${interpolate(
          enter,
          [0, 1],
          [34, 0],
        )}px`,
        scale: interpolate(exit, [0, 1], [0.98, 1], {
          output: "perceptual-scale",
        }),
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: `${interpolate(frame, [150, 177], [0, 100], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}%`,
          height: 4,
          backgroundColor: colors.red,
        }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 11,
            color: colors.greenBright,
            fontFamily: SANS,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: 2.2,
          }}
        >
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: "50%",
              backgroundColor: colors.greenBright,
              boxShadow: `0 0 0 6px ${colors.lineDark}`,
            }}
          />
          NEXAS DETECTED
        </div>
        <div
          style={{
            padding: "7px 12px",
            borderRadius: 999,
            backgroundColor: colors.redSoft,
            color: colors.red,
            fontFamily: SANS,
            fontSize: 16,
            fontWeight: 800,
          }}
        >
          0 / 1
        </div>
      </div>

      <div
        style={{
          marginTop: 22,
          color: colors.white,
          fontFamily: SERIF,
          fontSize: 39,
          fontWeight: 700,
          lineHeight: 1.08,
        }}
      >
        Your mistake: {mistake}
      </div>
      <div
        style={{
          marginTop: 14,
          color: "#BCC7B6",
          fontFamily: SANS,
          fontSize: 23,
          fontWeight: 600,
          lineHeight: 1.3,
        }}
      >
        You recognised the form. You missed the past-result tense.
      </div>
    </div>
  );
};
