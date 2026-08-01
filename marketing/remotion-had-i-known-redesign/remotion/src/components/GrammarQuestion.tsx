import { interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../fonts";
import { colors, layout } from "../theme";

export const GrammarQuestion: React.FC = () => {
  const frame = useCurrentFrame();
  const lessonOpacity = interpolate(frame, [0, 132, 142], [1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const loopOpacity = interpolate(frame, [289, 299], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = Math.max(lessonOpacity, loopOpacity);
  const blankOpeningOpacity = interpolate(frame, [0, 90, 104], [1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const blankOpacity = Math.max(blankOpeningOpacity, loopOpacity);

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: layout.clauseY,
          left: 500,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 52,
          fontWeight: 450,
          lineHeight: 1,
          translate: "0 -50%",
          whiteSpace: "nowrap",
          opacity,
        }}
      >
        the exam was today,
      </div>

      <div
        style={{
          position: "absolute",
          top: layout.secondLineY,
          left: 120,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 60,
          fontWeight: 450,
          lineHeight: 1,
          translate: "0 -50%",
          opacity,
        }}
      >
        I
      </div>

      <div
        style={{
          position: "absolute",
          top: layout.secondLineY,
          left: 742,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 52,
          fontWeight: 450,
          lineHeight: 1,
          translate: "0 -50%",
          whiteSpace: "nowrap",
          opacity,
        }}
      >
        last night.
      </div>

      <div
        style={{
          position: "absolute",
          top: 738,
          left: 218,
          width: 508,
          height: 4,
          borderRadius: 20,
          backgroundColor: colors.orangeSoft,
          opacity: blankOpacity,
        }}
      />
    </>
  );
};
