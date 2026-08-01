import {
  Easing,
  interpolate,
  interpolateColors,
  useCurrentFrame,
} from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type GrammarCardProps = {
  question: string;
  options: readonly [string, string, string];
  studentPick: number;
  correctPick: number;
};

const CursorArrow: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <svg
      viewBox="0 0 40 48"
      style={{
        position: "absolute",
        top: interpolate(frame, [82, 126], [690, 510], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        left: interpolate(frame, [82, 126], [790, 724], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        width: 38,
        height: 46,
        opacity: interpolate(frame, [80, 88, 132, 140], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        filter: "drop-shadow(0 4px 5px rgba(0,0,0,0.2))",
      }}
    >
      <path
        d="M4 3 L35 28 L21 30 L27 43 L19 47 L13 33 L4 42 Z"
        fill={colors.white}
        stroke={colors.ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const GrammarCard: React.FC<GrammarCardProps> = ({
  question,
  options,
  studentPick,
  correctPick,
}) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: "absolute",
        top: 142,
        left: 48,
        width: 868,
        minHeight: 800,
        padding: "38px 40px 42px",
        border: `1px solid ${colors.line}`,
        borderRadius: 26,
        backgroundColor: "rgba(255,254,250,0.97)",
        boxShadow: "0 18px 54px rgba(35,40,32,0.13)",
        opacity: interpolate(frame, [26, 42, 170, 196], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        translate: interpolate(frame, [26, 42, 170, 196], ["0px 28px", "0px 0px", "0px 0px", "-22px -46px"], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        scale: interpolate(frame, [170, 196], [1, 0.965], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          output: "perceptual-scale",
        }),
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <div
          style={{
            color: colors.clay,
            fontFamily: SANS,
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: 2.4,
          }}
        >
          C1 · KEY WORD TRANSFORMATION
        </div>
        <div
          style={{
            color: colors.inkSoft,
            fontFamily: SANS,
            fontSize: 16,
            fontWeight: 700,
          }}
        >
          1 POINT
        </div>
      </div>

      <div
        style={{
          marginTop: 35,
          maxWidth: 720,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 48,
          fontWeight: 400,
          lineHeight: 1.18,
          letterSpacing: -0.7,
        }}
      >
        {question}
      </div>

      <div style={{ marginTop: 38, display: "grid", gap: 14 }}>
        {options.map((option, index) => {
          const selected = index === studentPick;
          const correct = index === correctPick;
          const selection = selected
            ? interpolate(frame, [122, 132], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })
            : 0;
          const reveal = interpolate(frame, [148, 158], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div
              key={option}
              style={{
                height: 92,
                display: "grid",
                gridTemplateColumns: "74px 1fr auto",
                alignItems: "center",
                paddingRight: 26,
                border: `1.5px solid ${interpolateColors(
                  reveal,
                  [0, 1],
                  [
                    selected ? colors.green : colors.line,
                    selected ? colors.red : correct ? colors.green : colors.line,
                  ],
                )}`,
                borderRadius: 15,
                backgroundColor: interpolateColors(
                  reveal,
                  [0, 1],
                  [
                    selected ? colors.greenSoft : colors.surface,
                    selected ? colors.redSoft : correct ? colors.greenSoft : colors.surface,
                  ],
                ),
                boxShadow:
                  selected && selection > 0
                    ? "0 8px 24px rgba(64,86,58,0.13)"
                    : "none",
                opacity: interpolate(
                  frame,
                  [46 + index * 6, 57 + index * 6],
                  [0, 1],
                  {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  },
                ),
                translate: interpolate(
                  frame,
                  [46 + index * 6, 57 + index * 6],
                  ["0px 14px", "0px 0px"],
                  {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: Easing.bezier(0.16, 1, 0.3, 1),
                  },
                ),
              }}
            >
              <div
                style={{
                  display: "grid",
                  placeItems: "center",
                  color: colors.inkSoft,
                  fontFamily: SANS,
                  fontSize: 18,
                  fontWeight: 700,
                }}
              >
                {String.fromCharCode(65 + index)}
              </div>
              <div
                style={{
                  color: colors.ink,
                  fontFamily: SERIF,
                  fontSize: 34,
                  fontWeight: 700,
                }}
              >
                {option}
              </div>
              <div
                style={{
                  width: 22,
                  height: 22,
                  border: `2px solid ${
                    reveal > 0 && selected
                      ? colors.red
                      : reveal > 0 && correct
                        ? colors.green
                        : selection > 0
                          ? colors.green
                          : colors.line
                  }`,
                  borderRadius: "50%",
                  backgroundColor:
                    (selection > 0 && selected) || (reveal > 0 && correct)
                      ? reveal > 0 && selected
                        ? colors.red
                        : colors.green
                      : "transparent",
                  boxShadow:
                    selection > 0 && selected
                      ? `inset 0 0 0 5px ${colors.surface}`
                      : "none",
                }}
              />
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 30,
          display: "flex",
          alignItems: "center",
          gap: 15,
        }}
      >
        <div
          style={{
            flex: 1,
            height: 5,
            overflow: "hidden",
            borderRadius: 999,
            backgroundColor: colors.line,
          }}
        >
          <div
            style={{
              width: interpolate(frame, [60, 144], ["100%", "0%"], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              height: "100%",
              backgroundColor: colors.green,
            }}
          />
        </div>
        <div
          style={{
            color: colors.inkSoft,
            fontFamily: SANS,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: 1.6,
          }}
        >
          CHOOSE
        </div>
      </div>

      <CursorArrow />
    </div>
  );
};
