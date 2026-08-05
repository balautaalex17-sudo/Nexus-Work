import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { LanguageBlock } from "../components/LanguageBlock";
import { thirdConditionalContent } from "../content";

export const PatternScene: React.FC = () => {
  const frame = useCurrentFrame();
  const exitOpacity = interpolate(frame, [48, 54], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill name="Scene 5 - simplified third conditional pattern">
      <Interactive.Div
        name="Pattern heading"
        style={{
          position: "absolute",
          left: 110,
          top: 320,
          width: 720,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 24,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: 2.8,
          textAlign: "center",
          opacity:
            interpolate(frame, [2, 8], [0, 1], {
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
          left: 110,
          top: 470,
          width: 720,
          opacity:
            interpolate(frame, [2, 8], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) * exitOpacity,
          translate: interpolate(frame, [0, 11, 16, 48, 54], ["-760px 0px", "18px 0px", "0px 0px", "0px 0px", "-760px 0px"], {
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <LanguageBlock
          name="Past condition formula band"
          width={720}
          height={205}
          tone="sage"
          eyebrow="PAST CONDITION"
          arrow={false}
          fontSize={40}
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
          d="M470 700 V842"
          fill="none"
          stroke={colors.green}
          strokeWidth="5"
          strokeLinecap="round"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset={1 - interpolate(frame, [20, 31], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
        <path
          d="M457 827 L470 844 L483 827"
          fill="none"
          stroke={colors.green}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={interpolate(frame, [28, 32], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
      </svg>

      <Interactive.Div
        name="Past result formula"
        style={{
          position: "absolute",
          left: 110,
          top: 865,
          width: 720,
          opacity:
            interpolate(frame, [12, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) * exitOpacity,
          translate: interpolate(frame, [10, 22, 27, 48, 54], ["760px 0px", "-18px 0px", "0px 0px", "0px 0px", "760px 0px"], {
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <LanguageBlock
          name="Past result formula band"
          width={720}
          height={205}
          tone="forest"
          eyebrow="PAST RESULT"
          arrow={false}
          fontSize={39}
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
