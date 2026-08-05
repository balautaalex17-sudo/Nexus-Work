import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Interactive,
  interpolate,
  staticFile,
} from "remotion";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";

export const editorialEase = Easing.bezier(0.22, 1, 0.36, 1);

export const sceneProgress = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: editorialEase,
  });

export const PaperCanvas: React.FC<{
  children: ReactNode;
  name: string;
  showBrand?: boolean;
}> = ({ children, name, showBrand = false }) => (
  <AbsoluteFill
    name={name}
    style={{
      backgroundColor: colors.canvas,
      color: colors.ink,
      fontFamily: SANS,
      overflow: "hidden",
    }}
  >
    <svg
      aria-hidden="true"
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{
        position: "absolute",
        inset: 0,
        opacity: 0.045,
        mixBlendMode: "multiply",
      }}
    >
      <filter id="paper-grain">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.62"
          numOctaves="3"
          seed="27"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="1080" height="1920" filter="url(#paper-grain)" />
    </svg>

    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        top: 112,
        height: 1,
        backgroundColor: colors.line,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        bottom: 148,
        height: 1,
        backgroundColor: colors.line,
      }}
    />
    {showBrand ? <BrandLockup /> : null}
    {children}
  </AbsoluteFill>
);

export const BrandLockup: React.FC<{
  centered?: boolean;
  compact?: boolean;
  style?: CSSProperties;
}> = ({ centered = false, compact = false, style }) => (
  <Interactive.Div
    name="Nexas Work logo"
    style={{
      position: "absolute",
      left: centered ? "50%" : 80,
      top: compact ? 66 : 72,
      display: "flex",
      alignItems: "center",
      gap: compact ? 12 : 16,
      translate: centered ? "-50% 0px" : undefined,
      zIndex: 50,
      ...style,
    }}
  >
    <Img
      src={staticFile("brand/nexas-emblem.png")}
      style={{
        width: compact ? 40 : 54,
        height: compact ? 40 : 54,
        objectFit: "contain",
      }}
    />
    <div
      style={{
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: compact ? 26 : 34,
        lineHeight: 1,
        fontWeight: 700,
        letterSpacing: -0.8,
        whiteSpace: "nowrap",
      }}
    >
      Nexas Work
    </div>
  </Interactive.Div>
);

export const StageLabel: React.FC<{
  children: ReactNode;
  color?: string;
  top?: number;
  opacity?: number;
}> = ({ children, color = colors.green, top = 190, opacity = 1 }) => (
  <Interactive.Div
    name={`${String(children)} stage label`}
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top,
      color,
      fontSize: 27,
      lineHeight: 1,
      fontWeight: 700,
      letterSpacing: 4.2,
      textAlign: "center",
      textTransform: "uppercase",
      opacity,
    }}
  >
    {children}
  </Interactive.Div>
);

export const VocabularyCard: React.FC<{
  word: string;
  definition?: string;
  width?: number;
  height?: number;
  success?: boolean;
  hidden?: boolean;
  compact?: boolean;
  style?: CSSProperties;
  name?: string;
}> = ({
  word,
  definition,
  width = 500,
  height = definition ? 224 : 116,
  success = false,
  hidden = false,
  compact = false,
  style,
  name = "Reusable vocabulary card",
}) => (
  <Interactive.Div
    name={name}
    style={{
      position: "absolute",
      width,
      height,
      padding: definition ? "30px 34px 26px" : "0 30px",
      borderRadius: 12,
      border: `2px solid ${success ? colors.green : colors.inkMid}`,
      backgroundColor: success ? colors.green : colors.surface,
      color: success ? colors.white : colors.ink,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      boxShadow: success
        ? "0 20px 46px rgba(72, 96, 64, 0.20)"
        : "0 16px 40px rgba(44, 44, 36, 0.09)",
      overflow: "hidden",
      ...style,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 14,
        right: 14,
        top: 12,
        height: 1,
        backgroundColor: success ? "rgba(255,255,255,0.32)" : colors.line,
      }}
    />
    {hidden ? (
      <>
        <div
          style={{
            width: "72%",
            height: 6,
            backgroundColor: colors.line,
            marginBottom: 15,
          }}
        />
        <div
          style={{
            color: colors.inkSoft,
            fontSize: compact ? 24 : 29,
            fontWeight: 700,
            letterSpacing: 3.2,
          }}
        >
          WORD HIDDEN
        </div>
      </>
    ) : (
      <>
        <div
          style={{
            fontSize: compact ? 38 : definition ? 58 : 52,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: compact ? 2.4 : 3.8,
          }}
        >
          {word.toUpperCase()}
        </div>
        {definition ? (
          <div
            style={{
              marginTop: 22,
              maxWidth: width - 70,
              color: success ? "rgba(255,255,255,0.86)" : colors.inkSoft,
              fontSize: 34,
              lineHeight: 1.22,
              fontWeight: 600,
            }}
          >
            {definition}
          </div>
        ) : null}
      </>
    )}
  </Interactive.Div>
);

export const MemoryArchive: React.FC<{
  top?: number;
  left?: number;
  width?: number;
  accent?: string;
  drawerOpen?: number;
  label?: string;
  opacity?: number;
}> = ({
  top = 1260,
  left = 150,
  width = 780,
  accent = colors.green,
  drawerOpen = 0,
  label = "MEMORY ARCHIVE",
  opacity = 1,
}) => (
  <Interactive.Div
    name="Reusable paper memory archive"
    style={{
      position: "absolute",
      left,
      top,
      width,
      height: 274,
      opacity,
      zIndex: 12,
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        border: `2px solid ${colors.inkMid}`,
        backgroundColor: colors.surface,
        boxShadow: "0 24px 50px rgba(44, 44, 36, 0.10)",
      }}
    />
    {[44, 113, 182].map((slotTop, index) => (
      <div
        key={slotTop}
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          top: slotTop,
          height: 44,
          borderTop: `1px solid ${colors.line}`,
          borderBottom: `1px solid ${colors.line}`,
          backgroundColor: index === 1 ? colors.greenSoft : colors.canvas,
        }}
      />
    ))}
    <div
      style={{
        position: "absolute",
        left: 54,
        right: 54,
        top: 98,
        height: 82,
        border: `2px solid ${accent}`,
        backgroundColor: colors.surface,
        translate: `0px ${drawerOpen * 34}px`,
        boxShadow:
          drawerOpen > 0
            ? "0 17px 26px rgba(44, 44, 36, 0.12)"
            : "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 32,
          width: 76,
          height: 9,
          borderRadius: 99,
          backgroundColor: accent,
          translate: "-50% 0px",
          opacity: 0.78,
        }}
      />
    </div>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: -47,
        color: colors.inkSoft,
          fontSize: 26,
        fontWeight: 700,
        letterSpacing: 4.1,
        textAlign: "center",
      }}
    >
      {label}
    </div>
  </Interactive.Div>
);

export const MemoryPathway: React.FC<{
  path: string;
  progress: number;
  color?: string;
  baseColor?: string;
  strokeWidth?: number;
  opacity?: number;
  baseOpacity?: number;
  name?: string;
}> = ({
  path,
  progress,
  color = colors.green,
  baseColor = colors.line,
  strokeWidth = 6,
  opacity = 1,
  baseOpacity = 0.72,
  name = "Reusable memory pathway",
}) => (
  <Interactive.Svg
    name={name}
    width="1080"
    height="1920"
    viewBox="0 0 1080 1920"
    style={{ position: "absolute", inset: 0, opacity }}
  >
    <path
      d={path}
      fill="none"
      stroke={baseColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={baseOpacity}
    />
    <path
      d={path}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength="1"
      strokeDasharray="1"
      strokeDashoffset={1 - Math.max(0, Math.min(1, progress))}
    />
  </Interactive.Svg>
);

export const CueCard: React.FC<{
  children: ReactNode;
  left: number;
  top: number;
  width: number;
  opacity?: number;
  active?: boolean;
  muted?: boolean;
  style?: CSSProperties;
}> = ({
  children,
  left,
  top,
  width,
  opacity = 1,
  active = false,
  muted = false,
  style,
}) => (
  <Interactive.Div
    name={`${String(children)} retrieval cue`}
    style={{
      position: "absolute",
      left,
      top,
      width,
      minHeight: 74,
      padding: "18px 20px",
      border: `2px solid ${
        active ? colors.green : muted ? colors.red : colors.line
      }`,
      backgroundColor: active ? colors.greenSoft : colors.surface,
      color: muted ? colors.inkSoft : colors.ink,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      fontSize: 32,
      lineHeight: 1.1,
      fontWeight: 700,
      opacity,
      boxShadow: active
        ? "0 12px 28px rgba(72, 96, 64, 0.12)"
        : "0 10px 24px rgba(44, 44, 36, 0.06)",
      ...style,
    }}
  >
    {children}
  </Interactive.Div>
);

export const SafeAreaOverlay: React.FC<{ show: boolean }> = ({ show }) =>
  show ? (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 100 }}>
      <div
        style={{
          position: "absolute",
          left: 80,
          right: 220,
          top: 100,
          bottom: 300,
          border: `3px dashed ${colors.red}`,
          opacity: 0.45,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 539,
          top: 0,
          bottom: 0,
          width: 2,
          backgroundColor: colors.red,
          opacity: 0.18,
        }}
      />
    </AbsoluteFill>
  ) : null;

export const SerifHeadline: React.FC<{
  children: ReactNode;
  top: number;
  fontSize?: number;
  opacity?: number;
  color?: string;
  style?: CSSProperties;
  name: string;
}> = ({
  children,
  top,
  fontSize = 88,
  opacity = 1,
  color = colors.ink,
  style,
  name,
}) => (
  <Interactive.Div
    name={name}
    style={{
      position: "absolute",
      left: 120,
      right: 120,
      top,
      color,
      fontFamily: SERIF,
      fontSize,
      lineHeight: 0.98,
      fontWeight: 700,
      letterSpacing: -3.8,
      textAlign: "center",
      opacity,
      ...style,
    }}
  >
    {children}
  </Interactive.Div>
);
