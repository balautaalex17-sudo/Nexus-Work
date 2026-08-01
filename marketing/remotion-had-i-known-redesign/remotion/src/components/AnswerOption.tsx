import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors, layout } from "../theme";

type AnswerOptionProps = {
  label: "A" | "B" | "C";
  text: string;
  index: 0 | 1 | 2;
  entranceFrame: number;
  phraseOwnedByReveal?: boolean;
};

export const AnswerOption: React.FC<AnswerOptionProps> = ({
  label,
  text,
  index,
  entranceFrame,
  phraseOwnedByReveal = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({
    frame: Math.max(0, frame - entranceFrame),
    fps,
    durationInFrames: 13,
    config: { damping: 22, stiffness: 170, mass: 0.7 },
  });
  const dismiss = interpolate(frame, [90, 98], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const direction = index === 0 ? -1 : index === 2 ? 1 : 0;

  return (
    <div
      style={{
        position: "absolute",
        top: layout.optionY[index] - 66,
        left: 110,
        width: 790,
        height: 132,
        borderTop: `3px solid ${colors.rule}`,
        borderBottom: index === 2 ? `3px solid ${colors.rule}` : undefined,
        color: colors.ink,
        opacity: entrance * (1 - dismiss),
        translate: `${direction * 72 * dismiss}px ${20 * (1 - entrance)}px`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 66,
          left: 56,
          color: colors.greenMuted,
          fontFamily: SANS,
          fontSize: 27,
          fontWeight: 800,
          letterSpacing: 2,
          translate: "0 -50%",
        }}
      >
        {label}
      </div>
      {!phraseOwnedByReveal ? (
        <div
          style={{
            position: "absolute",
            top: 66,
            left: 0,
            width: "100%",
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 50,
            fontWeight: 500,
            lineHeight: 1,
            textAlign: "center",
            translate: "0 -50%",
          }}
        >
          {text}
        </div>
      ) : null}
    </div>
  );
};
