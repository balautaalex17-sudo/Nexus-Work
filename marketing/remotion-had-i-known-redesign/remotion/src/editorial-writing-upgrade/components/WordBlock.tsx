import type { CSSProperties } from "react";
import { Interactive } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";

type WordBlockTone = "meaning" | "weak" | "generic" | "precise" | "paper";

type WordBlockProps = {
  readonly name: string;
  readonly text: string;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height?: number;
  readonly tone?: WordBlockTone;
  readonly fontSize?: number;
  readonly opacity?: number;
  readonly translateX?: number;
  readonly translateY?: number;
  readonly scale?: number;
  readonly rotate?: number;
  readonly hollow?: boolean;
  readonly zIndex?: number;
  readonly style?: CSSProperties;
};

const toneColors = {
  meaning: {
    background: colors.surface,
    border: colors.inkMid,
    text: colors.ink,
    shadow: "rgba(44,44,36,0.18)",
  },
  weak: {
    background: "#F7ECE8",
    border: colors.red,
    text: colors.red,
    shadow: "rgba(168,84,72,0.16)",
  },
  generic: {
    background: colors.muted,
    border: "#AAA195",
    text: colors.inkSoft,
    shadow: "rgba(103,98,86,0.14)",
  },
  precise: {
    background: colors.greenSoft,
    border: colors.green,
    text: colors.greenHover,
    shadow: "rgba(93,112,82,0.18)",
  },
  paper: {
    background: colors.surface,
    border: colors.line,
    text: colors.ink,
    shadow: "rgba(44,44,36,0.12)",
  },
} as const;

export const WordBlock: React.FC<WordBlockProps> = ({
  name,
  text,
  left,
  top,
  width,
  height = 94,
  tone = "paper",
  fontSize = 39,
  opacity = 1,
  translateX = 0,
  translateY = 0,
  scale = 1,
  rotate = 0,
  hollow = false,
  zIndex = 10,
  style,
}) => {
  const palette = toneColors[tone];

  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        borderRadius: 9,
        border: `2px solid ${palette.border}`,
        backgroundColor: hollow ? "rgba(253,252,248,0.62)" : palette.background,
        color: palette.text,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: SANS,
        fontSize,
        lineHeight: 1,
        fontWeight: 700,
        letterSpacing: -0.9,
        whiteSpace: "nowrap",
        boxShadow: hollow
          ? `inset 0 0 0 5px ${palette.shadow}`
          : `0 7px 0 ${palette.shadow}, 0 13px 24px rgba(44,44,36,0.05)`,
        opacity,
        translate: `${translateX}px ${translateY}px`,
        scale,
        rotate: `${rotate}deg`,
        zIndex,
        ...style,
      }}
    >
      {text}
    </Interactive.Div>
  );
};
