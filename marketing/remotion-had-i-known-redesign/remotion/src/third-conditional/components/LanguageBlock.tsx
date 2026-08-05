import type { ReactNode } from "react";
import { Interactive } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";

export type LanguageBlockTone =
  | "neutral"
  | "sage"
  | "forest"
  | "error";

const palette = {
  neutral: {
    border: colors.ink,
    fill: colors.surface,
    text: colors.ink,
    eyebrow: colors.inkSoft,
  },
  sage: {
    border: colors.green,
    fill: colors.greenSoft,
    text: colors.ink,
    eyebrow: colors.green,
  },
  forest: {
    border: colors.green,
    fill: colors.green,
    text: colors.white,
    eyebrow: "rgba(255,255,255,0.74)",
  },
  error: {
    border: colors.red,
    fill: "#F7ECE8",
    text: colors.red,
    eyebrow: colors.red,
  },
} as const;

export const LanguageBlock: React.FC<{
  name: string;
  children: ReactNode;
  width: number;
  height: number;
  tone?: LanguageBlockTone;
  eyebrow?: string;
  arrow?: boolean;
  fontSize?: number;
  eyebrowFontSize?: number;
  contentPadding?: string;
  align?: "left" | "center";
}> = ({
  name,
  children,
  width,
  height,
  tone = "neutral",
  eyebrow,
  arrow = true,
  fontSize = 38,
  eyebrowFontSize = 19,
  contentPadding,
  align = "left",
}) => {
  const selected = palette[tone];
  const shape = arrow
    ? "polygon(0 0, calc(100% - 24px) 0, 100% 50%, calc(100% - 24px) 100%, 0 100%)"
    : "polygon(0 0, 100% 0, 100% 100%, 0 100%)";

  return (
    <Interactive.Div
      name={name}
      style={{
        position: "relative",
        width,
        height,
        backgroundColor: selected.border,
        clipPath: shape,
        filter: "drop-shadow(0 9px 13px rgba(44,44,36,0.075))",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 3,
          padding: contentPadding ?? (arrow ? "22px 30px 20px 22px" : "22px 24px"),
          backgroundColor: selected.fill,
          color: selected.text,
          clipPath: shape,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: align === "center" ? "center" : "flex-start",
          textAlign: align,
          fontFamily: SANS,
          fontSize,
          lineHeight: 1.08,
          fontWeight: 800,
          letterSpacing: -0.8,
          overflow: "hidden",
        }}
      >
        {eyebrow ? (
          <div
            style={{
              marginBottom: 12,
              color: selected.eyebrow,
              fontSize: eyebrowFontSize,
              lineHeight: 1,
              fontWeight: 900,
              letterSpacing: 1.6,
              whiteSpace: "nowrap",
            }}
          >
            {eyebrow}
          </div>
        ) : null}
        {children}
      </div>
    </Interactive.Div>
  );
};
