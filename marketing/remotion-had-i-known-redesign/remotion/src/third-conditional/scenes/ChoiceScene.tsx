import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";
import { ParallelSentenceTrack } from "../components/GrammarTimeline";
import { thirdConditionalContent } from "../content";

export const ChoiceScene: React.FC = () => {
  const frame = useCurrentFrame();
  const exitOpacity = interpolate(frame, [66, 75], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill name="Scene 2 - two parallel sentence tracks">
      <Interactive.Div
        name="Sentence choice tracks"
        style={{
          position: "absolute",
          left: 90,
          top: 410,
          width: 760,
          opacity: exitOpacity,
          translate: interpolate(frame, [69, 81], ["0px 0px", "0px -80px"], {
            easing: Easing.bezier(0.65, 0, 0.35, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <ParallelSentenceTrack
          option="A"
          condition={thirdConditionalContent.incorrectCondition}
          conditionColor={colors.red}
          conditionTint="rgba(168,84,72,0.10)"
          resultLineOne={`${thirdConditionalContent.resultSubject} ${thirdConditionalContent.resultAuxiliary}`}
          resultLineTwo={`${thirdConditionalContent.resultParticiple}.`}
          opacity={interpolate(frame, [0, 9], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
          offsetX={interpolate(frame, [0, 12, 17], [-780, 15, 0], {
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
        <div style={{ height: 122 }} />
        <ParallelSentenceTrack
          option="B"
          condition={thirdConditionalContent.correctCondition}
          conditionColor={colors.green}
          conditionTint="rgba(93,112,82,0.12)"
          resultLineOne={`${thirdConditionalContent.resultSubject} ${thirdConditionalContent.resultAuxiliary}`}
          resultLineTwo={`${thirdConditionalContent.resultParticiple}.`}
          opacity={interpolate(frame, [6, 15], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
          offsetX={interpolate(frame, [6, 18, 23], [780, -15, 0], {
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
      </Interactive.Div>

      <Interactive.Div
        name="Brief A or B decision prompt"
        style={{
          position: "absolute",
          left: 90,
          top: 1210,
          width: 760,
          color: colors.ink,
          textAlign: "center",
          fontFamily: SERIF,
          fontSize: 66,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: -2,
          opacity:
            interpolate(frame, [44, 48], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) *
            interpolate(frame, [65, 70], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          translate: interpolate(frame, [44, 49], ["0px 22px", "0px 0px"], {
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        A <span style={{ color: colors.inkSoft, fontFamily: SANS, fontSize: 40 }}>OR</span> B?
        <div
          style={{
            width: interpolate(frame, [47, 67], [0, 330], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            height: 5,
            margin: "24px auto 0",
            borderRadius: 999,
            backgroundColor: colors.clay,
          }}
        />
      </Interactive.Div>
    </AbsoluteFill>
  );
};
