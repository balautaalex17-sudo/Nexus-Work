import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { GrammarTimeline } from "../components/GrammarTimeline";
import { LanguageBlock } from "../components/LanguageBlock";
import { upperConditionResult } from "../content";

export const TestScene: React.FC = () => {
  const frame = useCurrentFrame();
  const timelineOpacity =
    interpolate(frame, [0, 8], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
    interpolate(frame, [66, 71], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const connectionProgress = interpolate(frame, [57, 65], [0, 1], {
    easing: Easing.bezier(0.22, 1, 0.36, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill name="Scene 3 - timeline mechanism tests both structures">
      <Interactive.Div
        name="Timeline test heading"
        style={{
          position: "absolute",
          left: 110,
          top: 330,
          width: 720,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 25,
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
              interpolate(frame, [3, 8], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }) *
              interpolate(frame, [35, 45], [1, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            translate: `${interpolate(frame, [17, 20, 23, 26, 30], [0, -11, 8, -5, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px ${interpolate(frame, [3, 13, 17, 34, 46], [-330, 12, -14, -14, 370], {
              easing: Easing.bezier(0.65, 0, 0.35, 1),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px`,
            rotate: `${interpolate(frame, [3, 13, 20, 31, 46], [-2, 1.2, -1.5, -1.5, 7], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}deg`,
          }}
        >
          <LanguageBlock
            name="Would have known condition candidate"
            width={330}
            height={190}
            tone={frame >= 18 ? "error" : "neutral"}
            eyebrow={frame >= 18 ? "MISALIGNED" : "CONDITION?"}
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
            opacity: interpolate(frame, [41, 46], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(
              frame,
              [41, 50, 57, 62],
              ["-430px 0px", "-74px 0px", "13px 0px", "0px 0px"],
              {
                easing: Easing.bezier(0.22, 1, 0.36, 1),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              },
            ),
          }}
        >
          <LanguageBlock
            name="Had known condition block"
            width={330}
            height={190}
            tone="sage"
            eyebrow="PAST PERFECT"
            fontSize={42}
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
          left: 432,
          top: 805,
          width: 5,
          height: 92,
          borderRadius: 999,
          backgroundColor: colors.red,
          opacity:
            interpolate(frame, [18, 21], [0, 0.78], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }) *
            interpolate(frame, [33, 39], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          rotate: "4deg",
        }}
      />
    </AbsoluteFill>
  );
};
