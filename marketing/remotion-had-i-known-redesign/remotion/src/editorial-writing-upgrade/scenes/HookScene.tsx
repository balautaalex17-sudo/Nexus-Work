import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";

export const HookScene: React.FC<{ readonly thumbnailMode?: boolean }> = ({
  thumbnailMode = false,
}) => {
  const frame = useCurrentFrame();
  const settle = thumbnailMode
    ? 1
    : interpolate(frame, [0, 6], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.22, 1, 0.36, 1),
      });
  const critiqueSettle = thumbnailMode
    ? 1
    : interpolate(frame, [2, 9], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.22, 1, 0.36, 1),
      });
  const sag = thumbnailMode
    ? 1
    : interpolate(frame, [5, 14], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.4, 0, 0.2, 1),
      });
  const exit = thumbnailMode
    ? 0
    : interpolate(frame, [54, 60], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  return (
    <Interactive.Div
      name="Immediate C1 writing hook"
      style={{
        position: "absolute",
        inset: 0,
        opacity: 1 - exit,
      }}
    >
      <Interactive.Div
        name="Correct hook statement"
        style={{
          position: "absolute",
          left: 150,
          top: 530,
          width: 780,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 118,
          lineHeight: 0.96,
          fontWeight: 700,
          letterSpacing: -4.8,
          textAlign: "center",
          opacity: 0.82 + settle * 0.18,
          translate: `0px ${(1 - settle) * 10}px`,
        }}
      >
        CORRECT.
      </Interactive.Div>

      <svg
        width="58"
        height="58"
        viewBox="0 0 58 58"
        style={{
          position: "absolute",
          left: 800,
          top: 555,
          opacity: 0.55 + settle * 0.45,
        }}
      >
        <path
          d="M10 31 L23 43 L49 13"
          fill="none"
          stroke={colors.green}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="72"
          strokeDashoffset={72 * (1 - settle)}
        />
      </svg>

      <Interactive.Div
        name="C1 weakness hook statement"
        style={{
          position: "absolute",
          left: 220,
          top: 710,
          width: 640,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 50,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: -2.2,
          textAlign: "center",
          opacity: 0.68 + critiqueSettle * 0.32,
          translate: `0px ${(1 - critiqueSettle) * 14}px`,
        }}
      >
        BUT TOO{" "}
        <span
          style={{
            display: "inline-flex",
            color: colors.red,
            opacity: 1 - sag * 0.24,
          }}
        >
          {Array.from("WEAK").map((letter, index) => (
            <span
              key={`${letter}-${index}`}
              style={{
                display: "inline-block",
                translate: `0px ${sag * [1, 7, 10, 4][index]}px`,
                rotate: `${sag * [-1, 0.7, -0.5, 1][index]}deg`,
              }}
            >
              {letter}
            </span>
          ))}
        </span>{" "}
        FOR C1.
      </Interactive.Div>

      <Interactive.Div
        name="Hook proofreading rule"
        style={{
          position: "absolute",
          left: 300,
          top: 842,
          width: 480,
          height: 3,
          backgroundColor: colors.red,
          opacity: 0.28 + sag * 0.34,
          scale: `${0.76 + sag * 0.24} 1`,
        }}
      />

      <Interactive.Div
        name="Hook category marker"
        style={{
          position: "absolute",
          left: 150,
          top: 1048,
          width: 780,
          color: colors.greenHover,
          fontFamily: SANS,
          fontSize: 23,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: 3.8,
          textAlign: "center",
          opacity: thumbnailMode ? 1 : interpolate(frame, [12, 20], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        WRITING · PRECISION
      </Interactive.Div>
    </Interactive.Div>
  );
};
