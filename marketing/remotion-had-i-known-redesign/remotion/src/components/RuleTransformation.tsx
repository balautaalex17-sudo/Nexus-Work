import { interpolate, useCurrentFrame } from "remotion";
import { editorialProgress } from "../animation";
import { SERIF, SANS } from "../fonts";
import { colors, layout } from "../theme";

const tokenPosition = (
  frame: number,
  source: number,
  target: number,
  arc: number,
) => {
  const forward = editorialProgress(frame, 136, 166);
  const reverse = editorialProgress(frame, 282, 299);
  const state = frame < 282 ? forward : 1 - reverse;
  return {
    x: interpolate(state, [0, 1], [source, target]),
    y: layout.clauseY - Math.sin(state * Math.PI) * arc,
    state,
  };
};

const RuleLine: React.FC<{
  label: string;
  prefix: string;
  suffix: string;
  top: number;
  opacity: number;
}> = ({ label, prefix, suffix, top, opacity }) => (
  <div
    style={{
      position: "absolute",
      top,
      left: 150,
      width: 780,
      textAlign: "center",
      opacity,
    }}
  >
    <div
      style={{
        color: colors.orange,
        fontFamily: SANS,
        fontSize: 24,
        fontWeight: 800,
        letterSpacing: 4.4,
        marginBottom: 18,
      }}
    >
      {label}
    </div>
    <div
      style={{
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: 56,
        fontWeight: 500,
        lineHeight: 1,
      }}
    >
      <span style={{ color: colors.green, fontWeight: 700 }}>{prefix}</span>
      {suffix}
    </div>
  </div>
);

export const RuleTransformation: React.FC = () => {
  const frame = useCurrentFrame();
  const had = tokenPosition(frame, 170, 540, 30);
  const subject = tokenPosition(frame, 278, 440, -12);
  const known = tokenPosition(frame, 392, 690, 12);
  const lowercaseOpacity = interpolate(had.state, [0.22, 0.78], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const detailIn = editorialProgress(frame, 158, 178);
  const detailOut = interpolate(frame, [276, 282], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const detailOpacity = detailIn * detailOut;
  const lineWidth = interpolate(frame, [160, 180], [0, 560], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: had.y,
          left: had.x,
          color: colors.orange,
          fontFamily: SERIF,
          fontSize: 60,
          fontWeight: 700,
          lineHeight: 1,
          translate: "-50% -50%",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ opacity: 1 - lowercaseOpacity }}>Had</span>
        <span
          style={{
            position: "absolute",
            inset: 0,
            opacity: lowercaseOpacity,
          }}
        >
          had
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          top: subject.y,
          left: subject.x,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 60,
          fontWeight: 500,
          lineHeight: 1,
          translate: "-50% -50%",
        }}
      >
        I
      </div>
      <div
        style={{
          position: "absolute",
          top: known.y,
          left: known.x,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 60,
          fontWeight: 500,
          lineHeight: 1,
          translate: "-50% -50%",
          whiteSpace: "nowrap",
        }}
      >
        known
      </div>

      <div
        style={{
          position: "absolute",
          top: 706,
          left: 0,
          width: "100%",
          color: colors.greenMuted,
          fontFamily: SANS,
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: 4.6,
          textAlign: "center",
          opacity: detailOpacity,
        }}
      >
        THIRD CONDITIONAL
      </div>
      <div
        style={{
          position: "absolute",
          top: 770,
          left: 260,
          width: lineWidth,
          height: 4,
          borderRadius: 20,
          backgroundColor: colors.orangeSoft,
          opacity: detailOut,
        }}
      />

      <RuleLine
        label="CONDITION"
        prefix="Had"
        suffix=" + subject + V3"
        top={830}
        opacity={
          editorialProgress(frame, 170, 184) * detailOut
        }
      />
      <RuleLine
        label="RESULT"
        prefix="would have"
        suffix=" + V3"
        top={1035}
        opacity={
          editorialProgress(frame, 180, 194) * detailOut
        }
      />
    </>
  );
};
