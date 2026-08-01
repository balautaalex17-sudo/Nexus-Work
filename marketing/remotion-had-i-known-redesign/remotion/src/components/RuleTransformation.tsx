import { Highlight, Underline } from "@remotion/rough-notation";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { HAND, SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type RuleTransformationProps = {
  invertedClause: string;
  expandedClause: string;
  resultFormula: string;
};

const Token: React.FC<{
  text: string;
  left: number;
  top: number;
  opacity: number;
  color?: string;
  rotate?: string;
}> = ({ text, left, top, opacity, color = colors.ink, rotate = "0deg" }) => (
  <div
    style={{
      position: "absolute",
      top,
      left,
      minWidth: 74,
      padding: "12px 16px 10px",
      border: `1.5px solid ${colors.rule}`,
      borderRadius: 6,
      backgroundColor: "rgba(255,254,250,0.95)",
      boxShadow: "0 7px 14px rgba(44,44,36,0.07)",
      color,
      fontFamily: SERIF,
      fontSize: 54,
      fontWeight: 700,
      lineHeight: 1,
      textAlign: "center",
      opacity,
      rotate,
      translate: "-50% 0",
    }}
  >
    {text}
  </div>
);

export const RuleTransformation: React.FC<RuleTransformationProps> = ({
  invertedClause,
  expandedClause,
  resultFormula,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [190, 202, 312, 326], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const rearrange = interpolate(frame, [211, 240], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const sourceOpacity = interpolate(frame, [207, 228], [1, 0.14], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const formulaIn = interpolate(frame, [240, 256], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });

  return (
    <div style={{ opacity, translate: "0px 48px" }}>
      <div
        style={{
          position: "absolute",
          top: 444,
          left: 154,
          color: colors.clay,
          fontFamily: SANS,
          fontSize: 20,
          fontWeight: 900,
          letterSpacing: 3.4,
        }}
      >
        THE HIDDEN IF-CLAUSE
      </div>
      <div
        style={{
          position: "absolute",
          top: 486,
          left: 152,
          width: 776,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 49,
          fontWeight: 650,
          lineHeight: 1.08,
        }}
      >
        <Highlight
          color="rgba(230, 220, 205, 0.86)"
          progress={interpolate(frame, [198, 214], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        >
          <span>{invertedClause}</span>
        </Highlight>{" "}
        hides the condition.
      </div>

      <div
        style={{
          position: "absolute",
          top: 592,
          left: 154,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 17,
          fontWeight: 900,
          letterSpacing: 2.8,
          opacity: sourceOpacity,
        }}
      >
        {invertedClause.toUpperCase()}
      </div>

      <Token
        text="If"
        left={interpolate(rearrange, [0, 1], [105, 226])}
        top={interpolate(rearrange, [0, 1], [736, 738])}
        opacity={rearrange}
        color={colors.clay}
        rotate="-1.5deg"
      />
      <Token
        text={frame < 224 ? "Had" : "had"}
        left={interpolate(rearrange, [0, 1], [258, 510])}
        top={interpolate(rearrange, [0, 1], [638, 738])}
        opacity={1}
        color={colors.clay}
        rotate="1deg"
      />
      <Token
        text="I"
        left={interpolate(rearrange, [0, 1], [430, 368])}
        top={interpolate(rearrange, [0, 1], [638, 738])}
        opacity={1}
      />
      <Token
        text="known"
        left={interpolate(rearrange, [0, 1], [650, 702])}
        top={interpolate(rearrange, [0, 1], [638, 738])}
        opacity={1}
        rotate="-0.8deg"
      />

      <div
        style={{
          position: "absolute",
          top: 846,
          left: 0,
          width: "100%",
          color: colors.greenDark,
          fontFamily: HAND,
          fontSize: 33,
          fontWeight: 700,
          textAlign: "center",
          opacity: rearrange,
        }}
      >
        {invertedClause} = {expandedClause}
      </div>

      <div
        style={{
          position: "absolute",
          top: 934,
          left: 142,
          width: 796,
          minHeight: 208,
          padding: "28px 34px",
          backgroundColor: "rgba(233, 238, 230, 0.94)",
          borderLeft: `8px solid ${colors.green}`,
          clipPath: "polygon(0 3%, 99% 0, 100% 96%, 1% 100%)",
          opacity: formulaIn,
          translate: interpolate(frame, [240, 256], ["0px 24px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.23, 1, 0.32, 1),
          }),
        }}
      >
        <div
          style={{
            color: colors.greenDark,
            fontFamily: SANS,
            fontSize: 18,
            fontWeight: 900,
            letterSpacing: 3.3,
          }}
        >
          PAST RESULT
        </div>
        <div
          style={{
            marginTop: 16,
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 62,
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          <Underline
            color={colors.green}
            progress={interpolate(frame, [253, 276], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            strokeWidth={5}
          >
            <span>{resultFormula}</span>
          </Underline>
        </div>
        <div
          style={{
            marginTop: 21,
            color: colors.inkSoft,
            fontFamily: SANS,
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          Past condition → past result. That is why B wins.
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 1184,
          left: 612,
          color: colors.clay,
          fontFamily: HAND,
          fontSize: 34,
          fontWeight: 700,
          rotate: "-3deg",
          opacity: interpolate(frame, [272, 288], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        save this pair ↗
      </div>
    </div>
  );
};
