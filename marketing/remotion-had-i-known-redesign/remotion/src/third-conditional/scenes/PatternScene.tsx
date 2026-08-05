import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { LanguageBlock } from "../components/LanguageBlock";
import { thirdConditionalContent } from "../content";
import { thirdConditionalLayout as layout } from "../layout";

const settle = Easing.bezier(0.22, 1, 0.36, 1);

export const PatternScene: React.FC = () => {
  const frame = useCurrentFrame();
  const exitOpacity = interpolate(frame, [88, 103], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill name="Scene 5 - simplified third conditional pattern">
      <Interactive.Div
        name="Pattern heading"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 305,
          width: layout.contentWidth,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 26,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: 2.8,
          textAlign: "center",
          opacity:
            interpolate(frame, [2, 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) * exitOpacity,
        }}
      >
        THE THIRD CONDITIONAL
      </Interactive.Div>

      <Interactive.Div
        name="Past condition formula"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 455,
          width: layout.contentWidth,
          opacity:
            interpolate(frame, [2, 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) * exitOpacity,
          translate: interpolate(frame, [0, 20, 88, 103], ["0px -28px", "0px 0px", "0px 0px", "0px -20px"], {
            easing: settle,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <LanguageBlock
          name="Past condition formula band"
          width={layout.contentWidth}
          height={230}
          tone="sage"
          eyebrow="PAST CONDITION"
          arrow={false}
          fontSize={38}
          align="center"
        >
          <div style={{ whiteSpace: "nowrap" }}>
            {thirdConditionalContent.conditionFormulaLead}{" "}
            <span style={{ color: colors.green, fontWeight: 900 }}>
              {thirdConditionalContent.conditionFormulaCore}
            </span>{" "}
            {thirdConditionalContent.conditionFormulaTail}
          </div>
        </LanguageBlock>
      </Interactive.Div>

      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0, opacity: exitOpacity }}
      >
        <path
          d={`M${layout.centerX} 700 V842`}
          fill="none"
          stroke={colors.green}
          strokeWidth="5"
          strokeLinecap="round"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset={1 - interpolate(frame, [23, 41], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
        <path
          d={`M${layout.centerX - 13} 827 L${layout.centerX} 844 L${layout.centerX + 13} 827`}
          fill="none"
          stroke={colors.green}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={interpolate(frame, [37, 45], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
      </svg>

      <Interactive.Div
        name="Past result formula"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 865,
          width: layout.contentWidth,
          opacity:
            interpolate(frame, [30, 42], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) * exitOpacity,
          translate: interpolate(frame, [28, 48, 88, 103], ["0px 28px", "0px 0px", "0px 0px", "0px 20px"], {
            easing: settle,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <LanguageBlock
          name="Past result formula band"
          width={layout.contentWidth}
          height={230}
          tone="forest"
          eyebrow="PAST RESULT"
          arrow={false}
          fontSize={37}
          align="center"
        >
          <div style={{ whiteSpace: "nowrap" }}>
            {thirdConditionalContent.resultFormulaLead}{" "}
            {thirdConditionalContent.resultFormulaTail}
          </div>
        </LanguageBlock>
      </Interactive.Div>
    </AbsoluteFill>
  );
};
