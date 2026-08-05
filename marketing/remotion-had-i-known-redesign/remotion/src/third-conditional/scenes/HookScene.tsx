import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { colors } from "../../theme";
import { thirdConditionalContent } from "../content";

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="Scene 1 - translated structure hook">
      <Interactive.Div
        name="Editorial hook"
        style={{
          position: "absolute",
          left: 90,
          top: 382,
          width: 760,
          color: colors.ink,
          fontFamily: SERIF,
          fontWeight: 700,
          letterSpacing: -3.2,
          textAlign: "center",
          opacity: interpolate(frame, [29, 38], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(
            frame,
            [0, 8, 29, 38],
            ["0px 12px", "0px 0px", "0px 0px", "0px -180px"],
            {
              easing: Easing.bezier(0.22, 1, 0.36, 1),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          ),
          scale: interpolate(frame, [29, 38], [1, 0.82], {
            easing: Easing.bezier(0.65, 0, 0.35, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          transformOrigin: "center top",
        }}
      >
        <div style={{ fontSize: 89, lineHeight: 0.98 }}>
          {thirdConditionalContent.hookTop}
        </div>
        <div
          style={{
            marginTop: 22,
            fontSize: 72,
            lineHeight: 0.98,
            whiteSpace: "nowrap",
            translate: interpolate(
              frame,
              [0, 10, 15],
              ["0px 0px", "4px 0px", "0px 0px"],
              {
                easing: Easing.bezier(0.22, 1, 0.36, 1),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              },
            ),
          }}
        >
          {thirdConditionalContent.hookBottomLead}{" "}
          <span
            style={{
              position: "relative",
              display: "inline-block",
              color: colors.clay,
              fontSize: 62,
              translate: interpolate(
                frame,
                [0, 9, 17, 23, 29],
                ["0px 20px", "6px 20px", "-6px 20px", "4px 0px", "0px 0px"],
                {
                  easing: Easing.bezier(0.65, 0, 0.35, 1),
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                },
              ),
            }}
          >
            {thirdConditionalContent.hookBottomShift}
          </span>
        </div>
        <div
          style={{
            width: interpolate(frame, [0, 15], [80, 704], {
              easing: Easing.bezier(0.22, 1, 0.36, 1),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            height: 7,
            margin: "42px auto 0",
            borderRadius: 999,
            backgroundColor: colors.green,
          }}
        />
      </Interactive.Div>
    </AbsoluteFill>
  );
};
