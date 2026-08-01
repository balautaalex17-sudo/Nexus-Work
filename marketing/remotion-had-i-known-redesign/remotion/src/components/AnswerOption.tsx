import { Circle, CrossedOff } from "@remotion/rough-notation";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type AnswerOptionProps = {
  label: string;
  text: string;
  index: number;
  studentPick: number;
  phraseOwnedByReveal?: boolean;
};

const optionTop = [910, 1035, 1160] as const;

export const AnswerOption: React.FC<AnswerOptionProps> = ({
  label,
  text,
  index,
  studentPick,
  phraseOwnedByReveal = false,
}) => {
  const frame = useCurrentFrame();
  const start = 38 + index * 6;
  const enter = interpolate(frame, [start, start + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const exit = interpolate(frame, [144, 164], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.77, 0, 0.175, 1),
  });
  const selected = index === studentPick;
  const circleProgress = selected
    ? interpolate(frame, [112, 132], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;
  const crossProgress = selected
    ? interpolate(frame, [145, 154], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <div
      style={{
        position: "absolute",
        top: optionTop[index] ?? optionTop[2],
        left: 154,
        width: 772,
        height: 94,
        display: "grid",
        gridTemplateColumns: "84px 1fr",
        alignItems: "center",
        border: `1.5px solid ${colors.rule}`,
        borderRadius: 8,
        backgroundColor: "rgba(255, 254, 250, 0.9)",
        boxShadow: "0 8px 18px rgba(44, 44, 36, 0.055)",
        opacity: enter * exit,
        translate: interpolate(
          frame,
          [start, start + 12],
          ["0px 22px", "0px 0px"],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.23, 1, 0.32, 1),
          },
        ),
      }}
    >
      <div
        style={{
          height: "100%",
          display: "grid",
          placeItems: "center",
          borderRight: `1.5px solid ${colors.rule}`,
          color: colors.greenDark,
          fontFamily: SANS,
          fontSize: 24,
          fontWeight: 900,
        }}
      >
        {label}
      </div>
      {!phraseOwnedByReveal ? (
        <div
          style={{
            justifySelf: "start",
            marginLeft: 38,
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 43,
            fontWeight: 560,
            lineHeight: 1,
          }}
        >
          <Circle color={colors.ink} progress={circleProgress} strokeWidth={3}>
            <CrossedOff
              color={colors.red}
              progress={crossProgress}
              strokeWidth={4}
            >
              <span>{text}</span>
            </CrossedOff>
          </Circle>
        </div>
      ) : null}
    </div>
  );
};
