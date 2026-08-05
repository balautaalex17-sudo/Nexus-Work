import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { colors } from "../../theme";
import { thirdConditionalContent } from "../content";
import { thirdConditionalLayout as layout } from "../layout";

const settle = Easing.bezier(0.22, 1, 0.36, 1);

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="Scene 1 - translated structure hook">
      <Interactive.Div
        name="Editorial hook"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 388,
          width: layout.contentWidth,
          color: colors.ink,
          fontFamily: SERIF,
          fontWeight: 700,
          letterSpacing: -2.8,
          textAlign: "center",
          opacity: interpolate(frame, [36, 48], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(
            frame,
            [0, 15, 36, 48],
            ["0px 10px", "0px 0px", "0px 0px", "0px -34px"],
            {
              easing: settle,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          ),
        }}
      >
        <div style={{ fontSize: 84, lineHeight: 0.98 }}>
          {thirdConditionalContent.hookTop}
        </div>
        <div
          style={{
            marginTop: 22,
            fontSize: 63,
            lineHeight: 0.98,
            whiteSpace: "nowrap",
            translate: interpolate(frame, [4, 20], ["0px 34px", "0px 0px"], {
              easing: settle,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {thirdConditionalContent.hookBottomLead}{" "}
          <span
            style={{
              position: "relative",
              display: "inline-block",
              color: colors.clay,
              fontSize: 52,
              translate: interpolate(frame, [7, 16, 23], ["0px 18px", "0px -5px", "0px 0px"], {
                easing: settle,
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {thirdConditionalContent.hookBottomShift}
          </span>
        </div>
        <div
          style={{
            width: interpolate(frame, [5, 25], [0, 560], {
              easing: settle,
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            height: 6,
            margin: "42px auto 0",
            borderRadius: 999,
            backgroundColor: colors.green,
          }}
        />
      </Interactive.Div>
    </AbsoluteFill>
  );
};
