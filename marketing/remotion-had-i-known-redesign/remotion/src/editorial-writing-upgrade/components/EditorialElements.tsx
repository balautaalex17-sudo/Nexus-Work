import { Interactive } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";

export const SceneLabel: React.FC<{
  readonly text: string;
  readonly top?: number;
  readonly color?: string;
  readonly opacity?: number;
}> = ({ text, top = 635, color = colors.inkSoft, opacity = 1 }) => (
  <Interactive.Div
    name={`${text} editorial label`}
    style={{
      position: "absolute",
      left: 150,
      top,
      width: 780,
      color,
      fontFamily: SANS,
      fontSize: 24,
      lineHeight: 1,
      fontWeight: 700,
      letterSpacing: 3.7,
      textAlign: "center",
      opacity,
    }}
  >
    {text}
  </Interactive.Div>
);

export const EditorialBaseline: React.FC<{
  readonly top?: number;
  readonly left?: number;
  readonly width?: number;
  readonly tone?: "neutral" | "weak" | "precise";
  readonly opacity?: number;
}> = ({
  top = 930,
  left = 150,
  width = 780,
  tone = "neutral",
  opacity = 1,
}) => (
  <Interactive.Div
    name="Sentence editorial baseline"
    style={{
      position: "absolute",
      left,
      top,
      width,
      height: 2,
      backgroundColor:
        tone === "weak"
          ? colors.red
          : tone === "precise"
            ? colors.green
            : colors.line,
      opacity,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 0,
        top: -5,
        width: 12,
        height: 12,
        borderRadius: "50%",
        border: `2px solid ${tone === "precise" ? colors.green : colors.inkSoft}`,
        backgroundColor: colors.canvas,
      }}
    />
    <div
      style={{
        position: "absolute",
        right: 0,
        top: -5,
        width: 12,
        height: 12,
        borderRadius: "50%",
        border: `2px solid ${tone === "precise" ? colors.green : colors.inkSoft}`,
        backgroundColor: colors.canvas,
      }}
    />
  </Interactive.Div>
);

export const EditorialBrackets: React.FC<{
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly opacity?: number;
}> = ({ left, top, width, height, opacity = 1 }) => (
  <svg
    width={width + 40}
    height={height + 40}
    viewBox={`0 0 ${width + 40} ${height + 40}`}
    style={{
      position: "absolute",
      left: left - 20,
      top: top - 20,
      opacity,
      zIndex: 22,
      overflow: "visible",
    }}
  >
    <path
      d={`M18 4 H4 V${height + 36} H18 M${width + 22} 4 H${width + 36} V${height + 36} H${width + 22}`}
      fill="none"
      stroke={colors.red}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SafeAreaOverlay: React.FC = () => (
  <Interactive.Div
    name="TikTok safe-area review overlay"
    style={{
      position: "absolute",
      left: 220,
      top: 160,
      width: 640,
      height: 1290,
      border: "3px dashed rgba(168,84,72,0.58)",
      zIndex: 100,
      pointerEvents: "none",
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 0,
        top: -42,
        color: colors.red,
        fontFamily: SANS,
        fontSize: 20,
        fontWeight: 700,
        letterSpacing: 2,
      }}
    >
      ESSENTIAL SAFE WIDTH
    </div>
  </Interactive.Div>
);
