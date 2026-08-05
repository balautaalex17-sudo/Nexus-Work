import { Interactive } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";

type TranscriptStripProps = {
  readonly label: string;
  readonly lead: string;
  readonly focus: string;
  readonly tail: string;
  readonly top: number;
  readonly progress?: number;
  readonly tone?: "neutral" | "incorrect" | "correct";
};

export const TranscriptStrip: React.FC<TranscriptStripProps> = ({
  label,
  lead,
  focus,
  tail,
  top,
  progress = 1,
  tone = "neutral",
}) => (
  <Interactive.Div
    name={`Transcript option ${label}`}
    style={{
      position: "absolute",
      left: 220,
      top,
      width: 640,
      minHeight: 124,
      borderTop: `2px solid ${colors.line}`,
      borderBottom: `2px solid ${colors.line}`,
      backgroundColor:
        tone === "correct"
          ? "rgba(237,241,233,0.58)"
          : tone === "incorrect"
            ? "rgba(247,236,232,0.5)"
            : "rgba(255,254,250,0.48)",
      color: colors.ink,
      display: "grid",
      gridTemplateColumns: "72px 1fr",
      alignItems: "center",
      fontFamily: SANS,
      opacity: progress,
      translate: `${(1 - progress) * 34}px 0px`,
    }}
  >
    <div
      style={{
        color:
          tone === "correct"
            ? colors.greenHover
            : tone === "incorrect"
              ? colors.red
              : colors.inkSoft,
        fontSize: 28,
        lineHeight: 1,
        fontWeight: 800,
        letterSpacing: 2.6,
        textAlign: "center",
      }}
    >
      {label}
    </div>
    <div
      style={{
        paddingRight: 16,
        fontSize: 44,
        lineHeight: 1.18,
        fontWeight: 700,
        letterSpacing: -1.25,
        whiteSpace: "nowrap",
      }}
    >
      {lead}
      <span
        style={{
          color:
            tone === "correct"
              ? colors.greenHover
              : tone === "incorrect"
                ? colors.red
                : colors.ink,
          borderBottom:
            tone === "neutral"
              ? `3px solid rgba(103,98,86,0.22)`
              : `3px solid ${tone === "correct" ? colors.green : colors.red}`,
        }}
      >
        {focus}
      </span>
      {tail}
    </div>
  </Interactive.Div>
);
