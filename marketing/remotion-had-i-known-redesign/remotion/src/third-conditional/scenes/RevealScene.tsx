import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { thirdConditionalContent } from "../content";

export const RevealScene: React.FC = () => {
  const frame = useCurrentFrame();
  const sceneOpacity =
    interpolate(frame, [0, 6], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
    interpolate(frame, [40, 48], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

  return (
    <AbsoluteFill name="Scene 4 - correct sentence reveal">
      <Interactive.Div
        name="Correct option B marker"
        style={{
          position: "absolute",
          left: 110,
          top: 392,
          width: 720,
          color: colors.green,
          fontFamily: SANS,
          fontSize: 50,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: 0.5,
          textAlign: "center",
          opacity: sceneOpacity,
          translate: interpolate(frame, [0, 8], ["-18px 0px", "0px 0px"], {
            easing: Easing.bezier(0.22, 1, 0.36, 1),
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
          left: 110,
          top: 590,
          width: 720,
          color: colors.ink,
          fontFamily: SANS,
          fontSize: 62,
          lineHeight: 1.18,
          fontWeight: 800,
          letterSpacing: -1.9,
          textAlign: "center",
          opacity: sceneOpacity,
          translate: interpolate(frame, [0, 10, 40, 48], ["0px 74px", "0px 0px", "0px 0px", "0px -86px"], {
            easing: Easing.bezier(0.22, 1, 0.36, 1),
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
        <div style={{ marginTop: 66, whiteSpace: "nowrap" }}>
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
          d="M470 684 V730"
          fill="none"
          stroke={colors.green}
          strokeWidth="5"
          strokeLinecap="round"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset={1 - interpolate(frame, [15, 27], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
        <path
          d="M458 716 L470 732 L482 716"
          fill="none"
          stroke={colors.green}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={interpolate(frame, [24, 28], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
      </svg>
    </AbsoluteFill>
  );
};
