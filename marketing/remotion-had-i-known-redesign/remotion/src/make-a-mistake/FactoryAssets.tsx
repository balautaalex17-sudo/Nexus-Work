import type { ReactNode } from "react";
import { Interactive } from "remotion";
import { SANS, SERIF } from "../fonts";
import { colors } from "../theme";
import {
  GuideCharacter,
  OfficialLogoLockup,
  PlatformReviewOverlay,
  WorkshopBackdrop,
  move,
  progress,
  workshopEaseInOut,
} from "../i-am-agree/WorkshopAssets";

export const CollocationFactory: React.FC<{
  frame: number;
  endProgress: number;
  children: ReactNode;
}> = ({ frame, endProgress, children }) => (
  <>
    <WorkshopBackdrop frame={frame} endProgress={endProgress} />
    <Interactive.Div
      name="Collocation factory work surface"
      style={{
        position: "absolute",
        left: 30,
        top: 490,
        width: 1020,
        height: 930,
        borderRadius: 60,
        border: `1px solid ${colors.line}`,
        backgroundColor: "rgba(255,254,250,0.88)",
        boxShadow: "0 28px 80px rgba(44,44,36,0.08)",
        opacity: 1 - endProgress * 0.7,
      }}
    />
    {children}
  </>
);

const Roller: React.FC<{
  left: number;
  top: number;
  rotation: number;
  opacity: number;
}> = ({ left, top, rotation, opacity }) => (
  <div
    style={{
      position: "absolute",
      left,
      top,
      width: 30,
      height: 30,
      borderRadius: "50%",
      border: `4px solid ${colors.inkSoft}`,
      backgroundColor: colors.surface,
      opacity,
      rotate: `${rotation}deg`,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 11,
        top: 1,
        width: 3,
        height: 20,
        borderRadius: 999,
        backgroundColor: colors.line,
      }}
    />
  </div>
);

export const ConveyorTrack: React.FC<{
  frame: number;
  opacity: number;
  choiceProgress: number;
  errorProgress: number;
  successProgress: number;
}> = ({ frame, opacity, choiceProgress, errorProgress, successProgress }) => (
  <Interactive.Div
    name="Y-shaped collocation conveyor"
    style={{
      position: "absolute",
      inset: 0,
      opacity,
      zIndex: 10,
    }}
  >
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0 }}
    >
      <path
        d="M105 841 H330"
        fill="none"
        stroke={colors.ink}
        strokeWidth="31"
        strokeLinecap="round"
      />
      <path
        d="M105 841 H330"
        fill="none"
        stroke={colors.accent}
        strokeWidth="19"
        strokeLinecap="round"
      />
      <path
        d="M330 841 C304 803 303 757 336 716"
        fill="none"
        stroke={colors.ink}
        strokeWidth="31"
        strokeLinecap="round"
      />
      <path
        d="M330 841 C304 803 303 757 336 716"
        fill="none"
        stroke={errorProgress > 0.08 ? colors.red : colors.accent}
        strokeWidth="19"
        strokeLinecap="round"
      />
      <path
        d="M330 841 C313 890 324 934 350 966"
        fill="none"
        stroke={colors.ink}
        strokeWidth="31"
        strokeLinecap="round"
      />
      <path
        d="M330 841 C313 890 324 934 350 966"
        fill="none"
        stroke={successProgress > 0.06 ? colors.green : colors.accent}
        strokeWidth="19"
        strokeLinecap="round"
      />
      <circle
        cx="330"
        cy="841"
        r="29"
        fill={colors.surface}
        stroke={colors.ink}
        strokeWidth="5"
      />
      <circle
        cx="330"
        cy="841"
        r="13"
        fill={choiceProgress > 0.02 ? colors.clay : colors.line}
        opacity={0.72 + Math.sin(frame * 0.24) * 0.08}
      />
    </svg>
    {[
      [118, 827],
      [190, 827],
      [262, 827],
      [304, 742],
      [309, 912],
    ].map(([left, top], index) => (
      <Roller
        key={`${left}-${top}`}
        left={left}
        top={top}
        rotation={move(
          frame,
          [0, 404],
          [0, 130 + index * 13],
          workshopEaseInOut,
        )}
        opacity={0.64}
      />
    ))}
  </Interactive.Div>
);

export const MechanicalConnector: React.FC<{
  kind: "square" | "round";
  tone: "neutral" | "error" | "success";
}> = ({ kind, tone }) => (
  <Interactive.Div
    name={`${kind} mechanical connector`}
    style={{
      position: "absolute",
      right: -50,
      top: kind === "round" ? 43 : 40,
      width: 54,
      height: kind === "round" ? 46 : 52,
      borderRadius: kind === "round" ? "23px" : "8px",
      border: `4px solid ${tone === "error" ? colors.red : tone === "success" ? colors.green : colors.ink}`,
      backgroundColor: tone === "success" ? colors.greenSoft : colors.surface,
      boxShadow: tone === "success" ? "0 0 0 8px rgba(93,112,82,0.08)" : "none",
      zIndex: 1,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 10,
        right: 10,
        top: "50%",
        height: 4,
        borderRadius: 999,
        backgroundColor:
          tone === "error"
            ? colors.red
            : tone === "success"
              ? colors.green
              : colors.line,
        translate: "0 -50%",
      }}
    />
  </Interactive.Div>
);

export const VerbModule: React.FC<{
  label: "DO" | "MAKE";
  left: number;
  top: number;
  appear: number;
  error: number;
  success: number;
  dimmed: number;
}> = ({ label, left, top, appear, error, success, dimmed }) => {
  const activeError = label === "DO" ? error : 0;
  const activeSuccess = label === "MAKE" ? success : 0;
  const connectorTone =
    activeError > 0.08 ? "error" : activeSuccess > 0.08 ? "success" : "neutral";

  return (
    <Interactive.Div
      name={`${label} verb choice module`}
      style={{
        position: "absolute",
        left,
        top,
        width: 184,
        height: 132,
        borderRadius: 28,
        border: `4px solid ${activeError > 0.08 ? colors.red : activeSuccess > 0.08 ? colors.green : colors.ink}`,
        backgroundColor: activeSuccess > 0.08 ? colors.green : colors.surface,
        color:
          activeSuccess > 0.08
            ? colors.white
            : activeError > 0.08
              ? colors.red
              : colors.ink,
        boxShadow:
          activeError > 0.08
            ? "0 0 0 10px rgba(168,84,72,0.07), 0 20px 36px rgba(44,44,36,0.1)"
            : activeSuccess > 0.08
              ? "0 0 0 10px rgba(93,112,82,0.08), 0 20px 36px rgba(44,44,36,0.1)"
              : "0 20px 36px rgba(44,44,36,0.1), inset 0 7px 0 rgba(255,255,255,0.22)",
        opacity: appear * (1 - dimmed * 0.55),
        scale: 1 + activeSuccess * 0.014 - activeError * 0.01,
        zIndex: 28,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 18,
          right: 18,
          top: 14,
          height: 9,
          borderRadius: 999,
          backgroundColor:
            activeSuccess > 0.08 ? "rgba(255,255,255,0.28)" : colors.accent,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: 8,
          fontFamily: SANS,
          fontSize: label === "MAKE" ? 43 : 50,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: label === "MAKE" ? 0.6 : 1.2,
        }}
      >
        {label}
      </div>
      <MechanicalConnector
        kind={label === "MAKE" ? "round" : "square"}
        tone={connectorTone}
      />
    </Interactive.Div>
  );
};

export const PhraseModule: React.FC<{
  left: number;
  top: number;
  appear: number;
  error: number;
  success: number;
  current: number;
  rotate: number;
}> = ({ left, top, appear, error, success, current, rotate }) => (
  <Interactive.Div
    name="A MISTAKE phrase module"
    style={{
      position: "absolute",
      left,
      top,
      width: 382,
      height: 132,
      opacity: appear,
      rotate: `${rotate}deg`,
      scale: 1 + success * 0.012 - error * 0.008,
      zIndex: 30,
      filter: "drop-shadow(0 20px 18px rgba(44,44,36,0.10))",
    }}
  >
    <svg
      width="382"
      height="132"
      viewBox="0 0 382 132"
      style={{ position: "absolute", inset: 0 }}
    >
      <path
        d="M4 4 H350 Q378 4 378 32 V100 Q378 128 350 128 H4 V91 C35 91 35 41 4 41 Z"
        fill={success > 0.04 ? colors.greenSoft : colors.surface}
        stroke={
          error > 0.08 ? colors.red : success > 0.04 ? colors.green : colors.ink
        }
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M28 18 H348"
        fill="none"
        stroke={success > 0.04 ? colors.green : colors.accent}
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M46 112 H344"
        fill="none"
        stroke={colors.line}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M46 112 H344"
        fill="none"
        stroke={colors.green}
        strokeWidth="7"
        strokeLinecap="round"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - current}
        opacity={current}
      />
    </svg>
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        paddingLeft: 22,
        paddingTop: 6,
        color: error > 0.08 ? colors.red : colors.ink,
        fontFamily: SANS,
        fontSize: 43,
        lineHeight: 1,
        fontWeight: 900,
        letterSpacing: 1,
      }}
    >
      A MISTAKE
    </div>
  </Interactive.Div>
);

export const ChoiceFork: React.FC<{
  frame: number;
  opacity: number;
  decisionProgress: number;
}> = ({ frame, opacity, decisionProgress }) => (
  <Interactive.Div
    name="Restrained viewer decision timer"
    style={{
      position: "absolute",
      left: 301,
      top: 746,
      width: 450,
      height: 190,
      opacity,
      zIndex: 36,
      pointerEvents: "none",
    }}
  >
    <svg
      width="450"
      height="190"
      viewBox="0 0 450 190"
      style={{ position: "absolute", inset: 0 }}
    >
      <rect
        x="7"
        y="7"
        width="436"
        height="176"
        rx="38"
        fill="none"
        stroke={colors.clay}
        strokeWidth="5"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - decisionProgress}
        opacity="0.62"
      />
      <circle
        cx="18"
        cy="95"
        r="7"
        fill={colors.clay}
        opacity={0.72 + Math.sin(frame * 0.28) * 0.1}
      />
    </svg>
  </Interactive.Div>
);

export const ErrorState: React.FC<{ opacity: number }> = ({ opacity }) => (
  <Interactive.Div
    name="Controlled connector rejection"
    style={{
      position: "absolute",
      left: 303,
      top: 692,
      width: 62,
      height: 52,
      opacity,
      zIndex: 46,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 24,
        top: -10,
        width: 5,
        height: 72,
        borderRadius: 999,
        backgroundColor: colors.red,
        rotate: "-36deg",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 24,
        top: -10,
        width: 5,
        height: 72,
        borderRadius: 999,
        backgroundColor: colors.red,
        rotate: "36deg",
      }}
    />
  </Interactive.Div>
);

export const SuccessState: React.FC<{
  progressValue: number;
  opacity: number;
}> = ({ progressValue, opacity }) => (
  <Interactive.Div
    name="Collocation lock current"
    style={{
      position: "absolute",
      left: 137,
      top: 1020,
      width: 532,
      height: 9,
      borderRadius: 999,
      backgroundColor: colors.green,
      boxShadow: "0 0 22px rgba(93,112,82,0.42)",
      transformOrigin: "left center",
      scale: `${progressValue} 1`,
      opacity,
      zIndex: 44,
    }}
  />
);

export const LearnerCharacter: React.FC<{
  frame: number;
  opacity: number;
  endProgress: number;
}> = ({ frame, opacity, endProgress }) => (
  <GuideCharacter
    frame={frame}
    opacity={opacity}
    endProgress={endProgress}
    left={590}
    top={1020}
    errorWindow={[168, 177, 196, 207]}
    confirmationWindow={[222, 235, 276, 288]}
  />
);

export const FactoryLessonText: React.FC<{
  children: ReactNode;
  name: string;
  top: number;
  opacity: number;
  size: number;
  supporting?: boolean;
}> = ({ children, name, top, opacity, size, supporting = false }) => (
  <Interactive.Div
    name={name}
    style={{
      position: "absolute",
      left: 130,
      top,
      width: 820,
      textAlign: "center",
      color: colors.ink,
      fontFamily: supporting ? SANS : SERIF,
      fontSize: size,
      lineHeight: supporting ? 1.15 : 1.04,
      fontWeight: supporting ? 850 : 700,
      letterSpacing: supporting ? -0.7 : -2.5,
      opacity,
      zIndex: 52,
    }}
  >
    {children}
  </Interactive.Div>
);

export const BrandEndFrame: React.FC<{
  opacity: number;
  textOpacity: number;
  logoOpacity: number;
}> = ({ opacity, textOpacity, logoOpacity }) => (
  <Interactive.Div
    name="Connected factory branded end frame"
    style={{
      position: "absolute",
      inset: 0,
      backgroundColor: "rgba(253,252,248,0.88)",
      opacity,
      zIndex: 58,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 30,
        top: 400,
        width: 1020,
        height: 920,
        borderRadius: 60,
        border: `1px solid ${colors.line}`,
        backgroundColor: "rgba(255,254,250,0.88)",
        boxShadow: "0 28px 80px rgba(44,44,36,0.08)",
        opacity: textOpacity,
        translate: `0px ${(1 - textOpacity) * 15}px`,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 130,
        top: 490,
        width: 820,
        textAlign: "center",
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: 86,
        lineHeight: 1.04,
        fontWeight: 700,
        letterSpacing: -3.1,
        opacity: textOpacity,
        translate: `0px ${(1 - textOpacity) * 15}px`,
      }}
    >
      <span style={{ color: colors.green }}>MAKE</span> a mistake{" "}
      <span style={{ color: colors.green }}>✓</span>
    </div>
    <div
      style={{
        position: "absolute",
        left: 140,
        top: 730,
        width: 800,
        textAlign: "center",
        color: colors.inkSoft,
        fontFamily: SANS,
        fontSize: 44,
        lineHeight: 1.2,
        fontWeight: 800,
        letterSpacing: -0.8,
        opacity: textOpacity,
      }}
    >
      Learn them in context.
    </div>
    <div
      style={{
        position: "absolute",
        left: 170,
        top: 890,
        width: 740,
        height: 34,
        borderRadius: 17,
        border: `3px solid ${colors.ink}`,
        backgroundColor: colors.muted,
        opacity: textOpacity,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 17,
          top: 10,
          width: 654,
          height: 7,
          borderRadius: 999,
          backgroundColor: colors.green,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 15,
          top: 4,
          width: 22,
          height: 22,
          borderRadius: "50%",
          border: `4px solid ${colors.green}`,
          backgroundColor: colors.surface,
        }}
      />
    </div>
    <OfficialLogoLockup
      left={540}
      top={1040}
      prominent
      centered
      opacity={logoOpacity}
    />
  </Interactive.Div>
);

export const PlatformSafeAreaOverlay: React.FC<{ show: boolean }> = ({
  show,
}) => (show ? <PlatformReviewOverlay /> : null);

export const FactoryLayoutVerificationOverlay: React.FC<{
  endProgress: number;
  factoryOpacity: number;
}> = ({ endProgress, factoryOpacity }) => (
  <Interactive.Div
    name="Temporary collocation layout verification guides"
    style={{
      position: "absolute",
      inset: 0,
      zIndex: 90,
      pointerEvents: "none",
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 539,
        top: 0,
        width: 2,
        height: 1920,
        backgroundColor: colors.clay,
        opacity: 0.72,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 30,
        top: 210,
        width: 1020,
        height: 1220,
        boxSizing: "border-box",
        border: `2px dashed ${colors.green}`,
        borderRadius: 60,
        opacity: factoryOpacity * 0.82,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 130,
        top: 310,
        width: 820,
        height: 1110,
        boxSizing: "border-box",
        border: `2px solid ${colors.clay}`,
        borderRadius: 24,
        opacity: factoryOpacity * 0.82,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 30,
        top: 400,
        width: 1020,
        height: 920,
        boxSizing: "border-box",
        border: `2px solid ${colors.green}`,
        borderRadius: 60,
        opacity: endProgress * 0.9,
      }}
    />
  </Interactive.Div>
);

export { OfficialLogoLockup, move, progress, workshopEaseInOut };
