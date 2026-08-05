import { Interactive } from "remotion";
import { editorialProgress } from "../../animation";
import { SANS } from "../../fonts";
import { colors } from "../../theme";

type SoundFragmentsProps = {
  readonly fragments: readonly [string, string, string, string, string];
  readonly frame: number;
  readonly opacity?: number;
};

const widths = [58, 112, 112, 92, 154] as const;
const starts = [236, 310, 438, 566, 674] as const;
const wordFrames = [4, 6, 13, 20, 23] as const;

export const SoundFragments: React.FC<SoundFragmentsProps> = ({
  fragments,
  frame,
  opacity = 1,
}) => (
  <Interactive.Div
    name="Compressed visual sound fragments"
    style={{
      position: "absolute",
      inset: 0,
      opacity,
    }}
  >
    {fragments.map((fragment, index) => {
      const enter = editorialProgress(
        frame,
        wordFrames[index] - 2,
        wordFrames[index] + 3,
      );
      const isCompressed = index === 1;

      return (
        <Interactive.Div
          key={`${fragment}-${index}`}
          name={
            isCompressed
              ? "Unclear compressed sound cluster"
              : `${fragment} heard sound fragment`
          }
          style={{
            position: "absolute",
            left: starts[index],
            top: 744,
            width: widths[index],
            height: 82,
            borderTop: `2px solid ${isCompressed ? colors.green : colors.line}`,
            borderBottom: `2px solid ${isCompressed ? colors.green : colors.line}`,
            backgroundColor: isCompressed
              ? "rgba(237,241,233,0.72)"
              : "rgba(255,254,250,0.7)",
            color: isCompressed ? colors.greenHover : colors.ink,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: SANS,
            fontSize: isCompressed ? 32 : 38,
            lineHeight: 1,
            fontWeight: 700,
            letterSpacing: isCompressed ? 3.5 : -0.8,
            opacity: enter,
            translate: `0px ${(1 - enter) * 12}px`,
          }}
        >
          {isCompressed ? (
            <svg width="80" height="34" viewBox="0 0 80 34">
              {[8, 22, 36, 50, 64, 76].map((x, barIndex) => (
                <line
                  key={x}
                  x1={x}
                  x2={x}
                  y1={17 - [6, 12, 8, 14, 9, 5][barIndex]}
                  y2={17 + [6, 12, 8, 14, 9, 5][barIndex]}
                  stroke={colors.greenHover}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              ))}
            </svg>
          ) : (
            fragment
          )}
        </Interactive.Div>
      );
    })}
  </Interactive.Div>
);
