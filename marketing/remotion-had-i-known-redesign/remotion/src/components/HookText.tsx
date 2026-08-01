import { Easing, interpolate, useCurrentFrame } from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type HookTextProps = {
  level: string;
  lead: string;
  payoff: string;
};

export const HookText: React.FC<HookTextProps> = ({ level, lead, payoff }) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: "absolute",
        top: 166,
        left: 74,
        width: 930,
        opacity: interpolate(frame, [0, 42, 60], [1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        translate: interpolate(frame, [40, 60], ["0px 0px", "0px -32px"], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
      }}
    >
      <div
        style={{
          color: colors.greenBright,
          fontFamily: SANS,
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: 3.1,
        }}
      >
        {level} · ONE-POINT DIAGNOSIS
      </div>
      <div
        style={{
          marginTop: 13,
          color: colors.white,
          fontFamily: SERIF,
          fontSize: 63,
          fontWeight: 400,
          lineHeight: 1.04,
          letterSpacing: -1.2,
        }}
      >
        {lead}
      </div>
      <div
        style={{
          marginTop: 4,
          color: colors.white,
          fontFamily: SERIF,
          fontSize: 73,
          fontWeight: 700,
          lineHeight: 1.02,
          letterSpacing: -1.8,
        }}
      >
        <span style={{ color: colors.red }}>Still</span> {payoff.slice(8)}
      </div>
    </div>
  );
};
