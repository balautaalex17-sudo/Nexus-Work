import { Easing, interpolate, useCurrentFrame } from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type NexasInsightProps = {
  weakSkill: string;
  pattern: string;
  explanation: string;
  recommendation: string;
};

type InsightRowProps = {
  frame: number;
  start: number;
  index: number;
  label: string;
  value: string;
  tone?: "error" | "success" | "neutral";
};

const InsightRow: React.FC<InsightRowProps> = ({
  frame,
  start,
  index,
  label,
  value,
  tone = "neutral",
}) => {
  const progress = interpolate(frame, [start, start + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const toneColor =
    tone === "error"
      ? colors.red
      : tone === "success"
        ? colors.greenDark
        : colors.ink;
  const toneBackground =
    tone === "error"
      ? colors.redSoft
      : tone === "success"
        ? colors.greenSoft
        : colors.paper;

  return (
    <div
      style={{
        position: "relative",
        display: "grid",
        gridTemplateColumns: "52px 184px 1fr",
        alignItems: "center",
        minHeight: 154,
        padding: "22px 24px 22px 14px",
        borderTop: index === 0 ? "none" : `1px solid ${colors.line}`,
        opacity: progress,
        translate: `${interpolate(progress, [0, 1], [24, 0])}px 0px`,
      }}
    >
      <div
        style={{
          width: 30,
          height: 30,
          display: "grid",
          placeItems: "center",
          border: `1px solid ${colors.line}`,
          borderRadius: "50%",
          backgroundColor: colors.surface,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 13,
          fontWeight: 800,
        }}
      >
        {String(index + 1).padStart(2, "0")}
      </div>
      <div
        style={{
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 15,
          fontWeight: 800,
          letterSpacing: 1.7,
          lineHeight: 1.25,
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <div
        style={{
          justifySelf: "start",
          maxWidth: 510,
          padding: "11px 15px 12px",
          borderRadius: 10,
          backgroundColor: toneBackground,
          color: toneColor,
          fontFamily: index === 2 ? SERIF : SANS,
          fontSize: index === 2 ? 27 : 23,
          fontWeight: 750,
          lineHeight: 1.25,
        }}
      >
        {value}
      </div>
    </div>
  );
};

export const NexasInsight: React.FC<NexasInsightProps> = ({
  weakSkill,
  pattern,
  explanation,
  recommendation,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [194, 211], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const exit = interpolate(frame, [344, 360], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.7, 0, 0.84, 0),
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 132,
        left: 48,
        width: 868,
        minHeight: 1058,
        overflow: "hidden",
        border: `1px solid ${colors.line}`,
        borderRadius: 26,
        backgroundColor: colors.surface,
        boxShadow: "0 22px 66px rgba(35,40,32,0.15)",
        opacity: enter * exit,
        translate: `0px ${interpolate(enter, [0, 1], [44, 0])}px`,
        scale: interpolate(exit, [0, 1], [0.98, 1], {
          output: "perceptual-scale",
        }),
      }}
    >
      <div style={{ padding: "36px 38px 28px" }}>
        <div
          style={{
            color: colors.green,
            fontFamily: SANS,
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: 2.2,
          }}
        >
          ANSWER ANALYSIS
        </div>
        <div
          style={{
            marginTop: 12,
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 49,
            fontWeight: 700,
            lineHeight: 1.06,
          }}
        >
          Nexas found why.
        </div>
        <div
          style={{
            marginTop: 10,
            color: colors.inkSoft,
            fontFamily: SANS,
            fontSize: 22,
            fontWeight: 600,
          }}
        >
          It separates the rule you knew from the tense you missed.
        </div>
      </div>

      <div style={{ padding: "0 24px" }}>
        <InsightRow
          frame={frame}
          start={198}
          index={0}
          label="Weak skill"
          value={weakSkill}
          tone="error"
        />
        <InsightRow
          frame={frame}
          start={232}
          index={1}
          label="Mistake pattern"
          value={pattern}
        />
        <InsightRow
          frame={frame}
          start={268}
          index={2}
          label="Rule"
          value={explanation}
        />
        <InsightRow
          frame={frame}
          start={302}
          index={3}
          label="Next practice"
          value={recommendation}
          tone="success"
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: 38,
          right: 38,
          bottom: 24,
          height: 5,
          overflow: "hidden",
          borderRadius: 999,
          backgroundColor: colors.line,
        }}
      >
        <div
          style={{
            width: `${interpolate(frame, [204, 330], [0, 100], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}%`,
            height: "100%",
            borderRadius: 999,
            backgroundColor: colors.green,
          }}
        />
      </div>
    </div>
  );
};
