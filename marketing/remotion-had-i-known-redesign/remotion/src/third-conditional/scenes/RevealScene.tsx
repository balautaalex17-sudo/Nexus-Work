import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { thirdConditionalContent } from "../content";
import { thirdConditionalLayout as layout } from "../layout";

const settle = Easing.bezier(0.22, 1, 0.36, 1);

export const RevealScene: React.FC = () => {
  const frame = useCurrentFrame();
  const sceneOpacity =
    interpolate(frame, [0, 10], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
    interpolate(frame, [40, 50], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

  return (
    <AbsoluteFill name="Scene 4 - correct sentence reveal">
      <Interactive.Div
        name="Correct option B marker"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 392,
          width: layout.contentWidth,
          color: colors.green,
          fontFamily: SANS,
          fontSize: 56,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: 0.5,
          textAlign: "center",
          opacity: sceneOpacity,
          translate: interpolate(frame, [0, 14], ["0px -10px", "0px 0px"], {
            easing: settle,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        B ✓
      </Interactive.Div>

      <Interactive.Div
        name="Completed third conditional sentence"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 590,
          width: layout.contentWidth,
          color: colors.ink,
          fontFamily: SANS,
          fontSize: 64,
          lineHeight: 1.18,
          fontWeight: 800,
          letterSpacing: -1.7,
          textAlign: "center",
          opacity: sceneOpacity,
          translate: interpolate(frame, [0, 18, 40, 50], ["0px 32px", "0px 0px", "0px 0px", "0px -28px"], {
            easing: settle,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div style={{ whiteSpace: "nowrap" }}>
          {thirdConditionalContent.conditionLead}{" "}
          <span
            style={{
              display: "inline-block",
              padding: "3px 10px 7px",
              borderBottom: `7px solid ${colors.green}`,
              backgroundColor: "rgba(237,241,233,0.82)",
              color: colors.green,
            }}
          >
            {thirdConditionalContent.correctCondition}
          </span>
          ,
        </div>
        <div style={{ marginTop: 62, whiteSpace: "nowrap" }}>
          {thirdConditionalContent.resultSubject}{" "}
          <span
            style={{
              display: "inline-block",
              padding: "3px 10px 7px",
              borderBottom: `7px solid ${colors.greenHover}`,
              backgroundColor: "rgba(93,112,82,0.09)",
              color: colors.greenHover,
            }}
          >
            {thirdConditionalContent.resultAuxiliary}{" "}
            {thirdConditionalContent.resultParticiple}
          </span>
          .
        </div>
      </Interactive.Div>

      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0, opacity: sceneOpacity }}
      >
        <path
          d={`M${layout.centerX} 684 V730`}
          fill="none"
          stroke={colors.green}
          strokeWidth="5"
          strokeLinecap="round"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset={1 - interpolate(frame, [18, 38], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
        <path
          d={`M${layout.centerX - 12} 716 L${layout.centerX} 732 L${layout.centerX + 12} 716`}
          fill="none"
          stroke={colors.green}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={interpolate(frame, [34, 42], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
      </svg>
    </AbsoluteFill>
  );
};
