import type { ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Interactive,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { SERIF, SANS } from "../../fonts";
import { colors } from "../../theme";

export const SceneCanvas: React.FC<{ children: ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      overflow: "hidden",
      backgroundColor: colors.canvas,
      color: colors.ink,
      fontFamily: SANS,
    }}
  >
    <Interactive.Div
      name="Restrained sage footer field"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 290,
        backgroundColor: "#EDF1E9",
        opacity: 0.72,
      }}
    />
    <Interactive.Div
      name="Editorial right rule"
      style={{
        position: "absolute",
        right: 54,
        top: 112,
        width: 2,
        height: 148,
        backgroundColor: "#D8CCBC",
      }}
    />
    {children}
  </AbsoluteFill>
);

export const BrandLine: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <Interactive.Div
    name="Restrained Nexas brand line"
    style={{
      position: "absolute",
      left: 78,
      top: 94,
      height: 46,
      display: "flex",
      alignItems: "center",
      gap: 14,
      opacity,
      zIndex: 20,
    }}
  >
    <Img
      name="Nexas emblem"
      src={staticFile("brand/nexas-emblem.png")}
      style={{ width: 36, height: 36, objectFit: "contain" }}
    />
    <span
      style={{
        fontFamily: SERIF,
        fontSize: 31,
        fontWeight: 700,
        letterSpacing: -0.8,
        color: colors.ink,
      }}
    >
      Nexas Work
    </span>
  </Interactive.Div>
);

export const SceneTitle: React.FC<{
  name: string;
  children: ReactNode;
  top?: number;
  size?: number;
  color?: string;
  align?: "left" | "center";
}> = ({
  name,
  children,
  top = 174,
  size = 82,
  color = colors.ink,
  align = "left",
}) => {
  const frame = useCurrentFrame();
  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        left: 78,
        right: 78,
        top,
        fontFamily: SERIF,
        fontSize: size,
        fontWeight: 700,
        lineHeight: 0.94,
        letterSpacing: -3.2,
        color,
        textAlign: align,
        opacity: interpolate(frame, [0, 8], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        translate: interpolate(frame, [0, 10], ["0px 18px", "0px 0px"], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        zIndex: 30,
      }}
    >
      {children}
    </Interactive.Div>
  );
};

export const AnnotationTag: React.FC<{
  name: string;
  label: string;
  left: number;
  top: number;
  tone: "red" | "sage" | "forest" | "charcoal";
  delay?: number;
}> = ({ name, label, left, top, tone, delay = 0 }) => {
  const frame = useCurrentFrame();
  const toneMap = {
    red: { foreground: colors.red, background: "#F8EDE9", border: "#DAB4AD" },
    sage: { foreground: colors.green, background: "#EDF1E9", border: "#C9D4C3" },
    forest: { foreground: "#486040", background: "#E5ECE2", border: "#ADC0A5" },
    charcoal: { foreground: colors.ink, background: "#F0EBE5", border: "#D8CCBC" },
  } as const;
  const selected = toneMap[tone];

  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        left,
        top,
        minHeight: 42,
        display: "flex",
        alignItems: "center",
        padding: "0 17px",
        border: `1px solid ${selected.border}`,
        borderRadius: 999,
        backgroundColor: selected.background,
        color: selected.foreground,
        fontFamily: SANS,
        fontSize: 24,
        fontWeight: 800,
        letterSpacing: 2.4,
        opacity: interpolate(frame, [delay, delay + 7], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        translate: interpolate(
          frame,
          [delay, delay + 8],
          ["0px 12px", "0px 0px"],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          },
        ),
        zIndex: 40,
      }}
    >
      {label}
    </Interactive.Div>
  );
};

export const FocusBracket: React.FC<{
  name: string;
  left: number;
  top: number;
  width: number;
  height: number;
  color: string;
  delay?: number;
}> = ({ name, left, top, width, height, color, delay = 0 }) => {
  const frame = useCurrentFrame();
  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        border: `3px solid ${color}`,
        borderRadius: 18,
        opacity: interpolate(frame, [delay, delay + 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        scale: interpolate(frame, [delay, delay + 8], [0.96, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.spring({ damping: 180 }),
          output: "perceptual-scale",
        }),
        boxShadow: `0 0 0 7px ${color}18`,
        zIndex: 35,
        pointerEvents: "none",
      }}
    />
  );
};

export const TapPulse: React.FC<{
  left: number;
  top: number;
  delay: number;
}> = ({ left, top, delay }) => {
  const frame = useCurrentFrame();
  return (
    <Interactive.Div
      name="Subtle product tap"
      style={{
        position: "absolute",
        left,
        top,
        width: 64,
        height: 64,
        borderRadius: 999,
        border: "3px solid #5D7052",
        backgroundColor: "rgba(237, 241, 233, 0.56)",
        opacity: interpolate(
          frame,
          [delay, delay + 3, delay + 12, delay + 16],
          [0, 1, 0.35, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          },
        ),
        scale: interpolate(frame, [delay, delay + 16], [0.42, 1.5], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          output: "perceptual-scale",
        }),
        zIndex: 45,
      }}
    />
  );
};

export const WorkflowRail: React.FC = () => (
  <Interactive.Div
    name="Mistake explanation next-step workflow"
    style={{
      position: "absolute",
      left: 116,
      right: 116,
      top: 1050,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 18,
      fontFamily: SANS,
      fontSize: 30,
      fontWeight: 800,
      color: colors.ink,
      zIndex: 20,
    }}
  >
    <span style={{ color: colors.red }}>Mistake</span>
    <span style={{ color: colors.inkSoft }}>→</span>
    <span style={{ color: colors.green }}>Explanation</span>
    <span style={{ color: colors.inkSoft }}>→</span>
    <span style={{ color: colors.greenHover }}>Next step</span>
  </Interactive.Div>
);

export const FinalLogo: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Interactive.Div
      name="Final Nexas Work lockup"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1320,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        opacity: interpolate(frame, [14, 27], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
        zIndex: 20,
      }}
    >
      <Img
        name="Final Nexas emblem"
        src={staticFile("brand/nexas-emblem.png")}
        style={{ width: 58, height: 58, objectFit: "contain" }}
      />
      <span
        style={{
          fontFamily: SERIF,
          fontSize: 45,
          fontWeight: 700,
          letterSpacing: -1.3,
          color: colors.ink,
        }}
      >
        Nexas Work
      </span>
    </Interactive.Div>
  );
};

export const SafeAreaOverlay: React.FC<{ show: boolean }> = ({ show }) =>
  show ? (
    <>
      <div
        style={{
          position: "absolute",
          left: 80,
          top: 100,
          width: 920,
          height: 1720,
          border: "3px dashed rgba(168, 84, 72, 0.72)",
          zIndex: 100,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 80,
          top: 360,
          width: 120,
          height: 1080,
          backgroundColor: "rgba(168, 84, 72, 0.09)",
          border: "2px dashed rgba(168, 84, 72, 0.45)",
          zIndex: 100,
          pointerEvents: "none",
        }}
      />
    </>
  ) : null;
