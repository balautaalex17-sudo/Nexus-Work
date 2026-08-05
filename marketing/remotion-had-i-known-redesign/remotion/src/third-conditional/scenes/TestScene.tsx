import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { GrammarTimeline } from "../components/GrammarTimeline";
import { LanguageBlock } from "../components/LanguageBlock";
import { upperConditionResult } from "../content";
import { thirdConditionalLayout as layout } from "../layout";

const settle = Easing.bezier(0.22, 1, 0.36, 1);
const mechanical = Easing.bezier(0.4, 0, 0.2, 1);

export const TestScene: React.FC = () => {
  const frame = useCurrentFrame();
  const timelineOpacity =
    interpolate(frame, [0, 12], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
    interpolate(frame, [93, 104], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const connectionProgress = interpolate(frame, [84, 102], [0, 1], {
    easing: settle,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill name="Scene 3 - timeline mechanism tests both structures">
      <Interactive.Div
        name="Timeline test heading"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 315,
          width: layout.contentWidth,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 28,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: 2.8,
          textAlign: "center",
          opacity: timelineOpacity,
        }}
      >
        TEST THE CONDITION
      </Interactive.Div>

      <GrammarTimeline
        opacity={timelineOpacity}
        connectionProgress={connectionProgress}
        resultText={upperConditionResult.result}
      >
        <Interactive.Div
          name="Rejected would-have-known block"
          style={{
            position: "absolute",
            inset: 0,
            opacity:
              interpolate(frame, [3, 10], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }) *
              interpolate(frame, [55, 67], [1, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            translate: `${interpolate(frame, [3, 22, 32, 52, 67], [-180, 0, 12, 12, -30], {
              easing: [settle, mechanical, Easing.linear, mechanical],
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px ${interpolate(frame, [3, 52, 67], [0, 0, 150], {
              easing: mechanical,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px`,
          }}
        >
          <LanguageBlock
            name="Would have known condition candidate"
            width={layout.blockWidth}
            height={layout.testBlockHeight}
            tone={frame >= 30 ? "error" : "neutral"}
            eyebrow={frame >= 30 ? "DOESN'T ALIGN" : "CONDITION?"}
            fontSize={36}
            align="center"
          >
            {upperConditionResult.incorrect}
          </LanguageBlock>
        </Interactive.Div>

        <Interactive.Div
          name="Accepted had-known block"
          style={{
            position: "absolute",
            inset: 0,
            opacity: interpolate(frame, [62, 72], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [62, 86], ["-210px 0px", "0px 0px"], {
              easing: settle,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <LanguageBlock
            name="Had known condition block"
            width={layout.blockWidth}
            height={layout.testBlockHeight}
            tone="sage"
            eyebrow="PAST PERFECT"
            fontSize={44}
            align="center"
          >
            {upperConditionResult.correct}
          </LanguageBlock>
        </Interactive.Div>
      </GrammarTimeline>

      <Interactive.Div
        name="Restrained jam registration mark"
        style={{
          position: "absolute",
          left: layout.contentLeft + layout.blockWidth + 8,
          top: 709,
          width: 4,
          height: 30,
          borderRadius: 999,
          backgroundColor: colors.red,
          opacity:
            interpolate(frame, [29, 35], [0, 0.78], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) *
            interpolate(frame, [53, 65], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
        }}
      />
    </AbsoluteFill>
  );
};
