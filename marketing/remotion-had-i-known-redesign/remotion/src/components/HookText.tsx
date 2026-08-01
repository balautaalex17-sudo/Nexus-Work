import { Easing, interpolate, useCurrentFrame } from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type HookTextProps = {
  level: string;
  lead: string;
  payoff: string;
  wrongAnswer: string;
  correctAnswer: string;
};

type CopyLayerProps = {
  frame: number;
  range: [number, number, number, number];
  kicker: string;
  children: React.ReactNode;
};

const CopyLayer: React.FC<CopyLayerProps> = ({ frame, range, kicker, children }) => {
  const opacity = interpolate(frame, range, [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const translateY = interpolate(frame, [range[0], range[1]], [12, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 100,
        left: 72,
        width: 936,
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <div
        style={{
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: 0.2,
        }}
      >
        {kicker}
      </div>
      {children}
    </div>
  );
};

export const HookText: React.FC<HookTextProps> = ({
  level,
  lead,
  payoff,
  wrongAnswer,
  correctAnswer,
}) => {
  const frame = useCurrentFrame();

  return (
    <>
      <CopyLayer frame={frame} range={[-1, 0, 38, 44]} kicker={level}>
        <div
          style={{
            marginTop: 10,
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 70,
            fontWeight: 700,
            lineHeight: 1.02,
            letterSpacing: -1.6,
          }}
        >
          {lead}
          <br />
          <span style={{ color: colors.red }}>{payoff}</span>
        </div>
      </CopyLayer>

      <CopyLayer frame={frame} range={[44, 45, 112, 118]} kicker="Which sounds right?">
        <div
          style={{
            marginTop: 11,
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 52,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: -1.1,
          }}
        >
          {wrongAnswer}
          <span style={{ color: colors.inkSoft, fontWeight: 400 }}> / </span>
          {correctAnswer}?
        </div>
      </CopyLayer>

      <CopyLayer frame={frame} range={[118, 120, 170, 178]} kicker="0 / 1">
        <div
          style={{
            marginTop: 9,
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 60,
            fontWeight: 700,
            lineHeight: 1.04,
            letterSpacing: -1.2,
          }}
        >
          I chose “{wrongAnswer}.”
          <br />
          <span style={{ color: colors.red }}>Wrong tense.</span>
        </div>
      </CopyLayer>

      <CopyLayer frame={frame} range={[179, 181, 269, 270]} kicker="Nexas Mistakes">
        <div
          style={{
            marginTop: 9,
            maxWidth: 900,
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 56,
            fontWeight: 700,
            lineHeight: 1.03,
            letterSpacing: -1.2,
          }}
        >
          It saved exactly what I missed.
          <br />
          <span style={{ color: colors.green }}>Next: similar practice.</span>
        </div>
      </CopyLayer>
    </>
  );
};
