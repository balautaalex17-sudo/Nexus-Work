import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";
import { ParallelSentenceTrack } from "../components/GrammarTimeline";
import { thirdConditionalContent } from "../content";
import { thirdConditionalLayout as layout } from "../layout";

const settle = Easing.bezier(0.22, 1, 0.36, 1);

export const ChoiceScene: React.FC = () => {
  const frame = useCurrentFrame();
  const exitOpacity = interpolate(frame, [48, 58], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill name="Scene 2 - two parallel sentence tracks">
      <Interactive.Div
        name="Sentence choice tracks"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 410,
          width: layout.contentWidth,
          opacity: exitOpacity,
          translate: interpolate(frame, [48, 58], ["0px 0px", "0px -24px"], {
            easing: settle,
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
          opacity={interpolate(frame, [0, 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
          offsetX={interpolate(frame, [0, 18], [-48, 0], {
            easing: settle,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
        <div style={{ height: 106 }} />
        <ParallelSentenceTrack
          option="B"
          condition={thirdConditionalContent.correctCondition}
          conditionColor={colors.green}
          conditionTint="rgba(93,112,82,0.12)"
          resultLineOne={`${thirdConditionalContent.resultSubject} ${thirdConditionalContent.resultAuxiliary}`}
          resultLineTwo={`${thirdConditionalContent.resultParticiple}.`}
          opacity={interpolate(frame, [8, 20], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
          offsetX={interpolate(frame, [8, 26], [48, 0], {
            easing: settle,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
      </Interactive.Div>

      <Interactive.Div
        name="Brief A or B decision prompt"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 1200,
          width: layout.contentWidth,
          color: colors.ink,
          textAlign: "center",
          fontFamily: SERIF,
          fontSize: 74,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: -2,
          opacity:
            interpolate(frame, [18, 26], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) *
            interpolate(frame, [46, 54], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          translate: interpolate(frame, [18, 28], ["0px 12px", "0px 0px"], {
            easing: settle,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        A <span style={{ color: colors.inkSoft, fontFamily: SANS, fontSize: 44 }}>OR</span> B?
      </Interactive.Div>
    </AbsoluteFill>
  );
};
