import { Easing, interpolate, useCurrentFrame } from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type GrammarQuestionProps = {
  questionLead: string;
  questionTail: string;
};

export const GrammarQuestion: React.FC<GrammarQuestionProps> = ({
  questionLead,
  questionTail,
}) => {
  const frame = useCurrentFrame();
  const loop = interpolate(frame, [420, 440], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lesson = interpolate(frame, [0, 185, 199], [1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const opacity = Math.max(lesson, loop);
  const openingClause = "Had I known";
  const remainder = questionLead.startsWith(openingClause)
    ? questionLead.slice(openingClause.length)
    : ` ${questionLead}`;

  return (
    <div style={{ opacity }}>
      <div
        style={{
          position: "absolute",
          top: 640,
          left: 152,
          color: colors.clay,
          fontFamily: SANS,
          fontSize: 19,
          fontWeight: 900,
          letterSpacing: 3.1,
        }}
      >
        WHICH ANSWER COMPLETES THE SENTENCE?
      </div>

      <div
        style={{
          position: "absolute",
          top: 690,
          left: 148,
          width: 790,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 53,
          fontWeight: 500,
          lineHeight: 1.22,
          letterSpacing: -0.6,
        }}
      >
        <span style={{ color: colors.clay, fontWeight: 700 }}>
          {openingClause}
        </span>
        {remainder}
      </div>

      <div
        style={{
          position: "absolute",
          top: 790,
          left: 156,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 53,
          fontWeight: 500,
          lineHeight: 1,
        }}
      >
        I
      </div>
      <div
        style={{
          position: "absolute",
          top: 838,
          left: 216,
          width: 494,
          height: 3,
          backgroundColor: colors.clay,
          opacity: 0.75,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 790,
          left: 734,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 48,
          fontWeight: 500,
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        {questionTail}
      </div>
    </div>
  );
};
