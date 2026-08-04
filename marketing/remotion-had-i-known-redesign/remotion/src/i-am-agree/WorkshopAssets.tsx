import type { CSSProperties, ReactNode } from "react";
import { Easing, Img, Interactive, interpolate, staticFile } from "remotion";
import { SANS, SERIF } from "../fonts";
import { colors } from "../theme";

export const workshopEase = Easing.bezier(0.23, 1, 0.32, 1);
export const workshopEaseInOut = Easing.bezier(0.77, 0, 0.175, 1);

export const progress = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: workshopEase,
  });

export const move = (
  frame: number,
  input: readonly number[],
  output: readonly number[],
  easing: typeof workshopEase | typeof workshopEaseInOut = workshopEase,
) =>
  interpolate(frame, input, output, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

export const OfficialLogoLockup: React.FC<{
  left: number;
  top: number;
  prominent?: boolean;
  large?: boolean;
  opacity?: number;
  centered?: boolean;
}> = ({
  left,
  top,
  prominent = false,
  large = false,
  opacity = 1,
  centered = false,
}) => (
  <Interactive.Div
    name={
      prominent
        ? "Official Nexas Work end logo"
        : "Official Nexas Work corner logo"
    }
    style={{
      position: "absolute",
      left,
      top,
      display: "flex",
      alignItems: "center",
      gap: prominent ? 22 : large ? 15 : 12,
      opacity,
      translate: centered ? "-50% 0" : undefined,
      zIndex: 60,
    }}
  >
    <Img
      name="Official Nexas emblem asset"
      src={staticFile("brand/nexas-emblem.png")}
      style={{
        width: prominent ? 92 : large ? 54 : 42,
        height: prominent ? 92 : large ? 54 : 42,
        objectFit: "contain",
      }}
    />
    <div
      style={{
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: prominent ? 56 : large ? 35 : 27,
        lineHeight: 1,
        fontWeight: 700,
        letterSpacing: prominent ? -1.8 : large ? -1.1 : -0.7,
        whiteSpace: "nowrap",
      }}
    >
      Nexas Work
    </div>
  </Interactive.Div>
);

const Gear: React.FC<{
  name: string;
  left: number;
  top: number;
  size: number;
  rotation: number;
  opacity: number;
}> = ({ name, left, top, size, rotation, opacity }) => (
  <Interactive.Div
    name={name}
    style={{
      position: "absolute",
      left,
      top,
      width: size,
      height: size,
      borderRadius: "50%",
      border: `14px solid ${colors.line}`,
      opacity,
      rotate: `${rotation}deg`,
    }}
  >
    {Array.from({ length: 8 }, (_, index) => (
      <div
        key={index}
        style={{
          position: "absolute",
          left: "50%",
          top: -29,
          width: 18,
          height: 35,
          borderRadius: 7,
          backgroundColor: colors.line,
          transformOrigin: `9px ${size / 2 + 29}px`,
          transform: `translateX(-9px) rotate(${index * 45}deg)`,
        }}
      />
    ))}
    <div
      style={{
        position: "absolute",
        inset: "29%",
        borderRadius: "50%",
        border: `7px solid ${colors.line}`,
      }}
    />
  </Interactive.Div>
);

export const WorkshopBackdrop: React.FC<{
  frame: number;
  endProgress: number;
  centered?: boolean;
  teachingShiftY?: number;
}> = ({ frame, endProgress, centered = false, teachingShiftY = 0 }) => (
  <>
    <Interactive.Div
      name="Warm paper background"
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: colors.canvas,
      }}
    />
    <Interactive.Div
      name="Workshop middle-ground panel"
      style={{
        position: "absolute",
        left: centered ? 30 : 58,
        top: centered ? 150 : 300,
        width: centered ? 1020 : 800,
        height: centered ? 1370 : 1120,
        borderRadius: centered ? 60 : 54,
        border: `1px solid ${colors.line}`,
        backgroundColor: "rgba(255, 254, 250, 0.78)",
        boxShadow: "0 28px 80px rgba(44, 44, 36, 0.08)",
        opacity: 1 - endProgress * 0.7,
      }}
    />
    <Interactive.Div
      name="Workshop green floor"
      style={{
        position: "absolute",
        left: centered ? 0 : -120,
        top: centered ? 1700 : 1290,
        width: 1080,
        height: centered ? 220 : 520,
        borderRadius: "52% 52% 0 0",
        backgroundColor: "#EDF1E9",
        opacity: 0.82 - endProgress * 0.52,
      }}
    />
    <Interactive.Div
      name="Overhead rail"
      style={{
        position: "absolute",
        left: centered ? 160 : 90,
        top: centered ? 540 + teachingShiftY : 470,
        width: centered ? 760 : 720,
        height: centered ? 14 : 18,
        borderRadius: 999,
        backgroundColor: colors.accent ?? "#E6DCCD",
        boxShadow: centered ? "none" : `inset 0 -4px 0 ${colors.line}`,
        opacity: 0.72 - endProgress * 0.52,
      }}
    />
    <Interactive.Div
      name="Right-side workshop pipe"
      style={{
        position: "absolute",
        left: 874,
        top: 218,
        width: 270,
        height: 1030,
        borderLeft: `18px solid ${colors.accent ?? "#E6DCCD"}`,
        borderBottom: `18px solid ${colors.accent ?? "#E6DCCD"}`,
        borderRadius: "0 0 0 90px",
        opacity: centered ? 0 : 0.48 - endProgress * 0.34,
      }}
    />
    <Gear
      name="Slow ambient gear"
      left={865}
      top={550}
      size={250}
      rotation={move(frame, [0, 290], [0, 22], workshopEaseInOut)}
      opacity={centered ? 0 : 0.42 - endProgress * 0.32}
    />
    <Gear
      name="Small counter gear"
      left={900}
      top={920}
      size={136}
      rotation={move(frame, [0, 290], [16, -18], workshopEaseInOut)}
      opacity={centered ? 0 : 0.3 - endProgress * 0.23}
    />
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{
        position: "absolute",
        inset: 0,
        opacity: centered ? 0 : 0.28 - endProgress * 0.2,
      }}
    >
      <path
        d="M78 1210 C170 1120 170 1020 96 944"
        fill="none"
        stroke={colors.line}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M814 390 C760 360 725 318 712 258"
        fill="none"
        stroke={colors.green}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  </>
);

export const SentenceTrack: React.FC<{
  frame: number;
  success: number;
  opacity: number;
  top?: number;
  prominent?: boolean;
  wide?: boolean;
}> = ({
  frame,
  success,
  opacity,
  top = 942,
  prominent = false,
  wide = false,
}) => (
  <Interactive.Div
    name="Sentence assembly track"
    style={{
      position: "absolute",
      left: wide ? 150 : 190,
      top,
      width: wide ? 760 : 700,
      height: prominent ? 116 : 104,
      opacity,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 20,
        height: prominent ? 40 : 36,
        borderRadius: prominent ? 18 : 16,
        border: `3px solid ${colors.ink}`,
        backgroundColor: colors.muted ?? "#F0EBE5",
        boxShadow: "0 10px 22px rgba(44,44,36,0.08)",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 20,
        top: prominent ? 37 : 35,
        width: wide ? 720 : 660,
        height: 6,
        borderRadius: 999,
        backgroundColor: colors.line,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: colors.green,
          transformOrigin: "left center",
          scale: `${success} 1`,
        }}
      />
    </div>
    {(wide ? [82, 276, 488, 700] : [78, 260, 468, 646]).map((left, index) => (
      <div
        key={left}
        style={{
          position: "absolute",
          left,
          top: prominent ? 80 : 72,
          width: prominent ? 24 : 22,
          height: prominent ? 24 : 22,
          borderRadius: "50%",
          border: `3px solid ${success > index / 4 ? colors.green : colors.inkSoft}`,
          backgroundColor: colors.surface,
          rotate: `${move(frame, [0, 290], [0, 80 + index * 12], workshopEaseInOut)}deg`,
        }}
      />
    ))}
  </Interactive.Div>
);

export const StateSlot: React.FC<{
  frame: number;
  open: number;
  rejected: number;
  opacity: number;
}> = ({ frame, open, rejected, opacity }) => (
  <Interactive.Div
    name="AM state-or-description slot"
    style={{
      position: "absolute",
      left: 260,
      top: 758,
      width: 430 * open,
      height: 118,
      borderRadius: 26,
      border: `3px dashed ${rejected > 0.05 ? colors.red : colors.clay}`,
      backgroundColor:
        rejected > 0.05
          ? "rgba(168, 84, 72, 0.08)"
          : "rgba(230, 220, 205, 0.42)",
      boxShadow:
        rejected > 0.05 ? "0 0 0 10px rgba(168, 84, 72, 0.06)" : "none",
      clipPath: `inset(0 ${100 - open * 100}% 0 0 round 26px)`,
      opacity,
      overflow: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 28,
        top: 19,
        color: rejected > 0.05 ? colors.red : colors.clay,
        fontFamily: SANS,
        fontSize: 18,
        fontWeight: 800,
        letterSpacing: 2.3,
        whiteSpace: "nowrap",
      }}
    >
      STATE / DESCRIPTION SLOT
    </div>
    <div
      style={{
        position: "absolute",
        left: 28,
        right: 28,
        bottom: 24,
        height: 16,
        borderRadius: 999,
        backgroundColor: colors.line,
      }}
    />
    <div
      style={{
        position: "absolute",
        right: 22,
        bottom: 17,
        width: 30,
        height: 30,
        borderRadius: "50%",
        backgroundColor: rejected > 0.05 ? colors.red : colors.clay,
        opacity: 0.74 + Math.sin(frame * 0.4) * 0.08,
      }}
    />
  </Interactive.Div>
);

export const SentenceModule: React.FC<{
  label: "I" | "AM" | "AGREE";
  left: number;
  top: number;
  width: number;
  appear: number;
  dimmed?: number;
  rejected?: number;
  showVerbTab?: number;
  rotate?: number;
  scale?: number;
}> = ({
  label,
  left,
  top,
  width,
  appear,
  dimmed = 0,
  rejected = 0,
  showVerbTab = 0,
  rotate = 0,
  scale = 1,
}) => (
  <Interactive.Div
    name={`${label} sentence module`}
    style={{
      position: "absolute",
      left,
      top,
      width,
      height: 130,
      borderRadius: 28,
      border: `4px solid ${rejected > 0.1 ? colors.red : colors.ink}`,
      backgroundColor: label === "AGREE" ? colors.green : colors.surface,
      color: label === "AGREE" ? colors.white : colors.ink,
      boxShadow:
        rejected > 0.1
          ? "0 0 0 12px rgba(168, 84, 72, 0.08), 0 20px 36px rgba(44,44,36,0.12)"
          : "0 20px 36px rgba(44,44,36,0.12), inset 0 7px 0 rgba(255,255,255,0.22)",
      opacity: appear * (1 - dimmed * 0.58),
      rotate: `${rotate}deg`,
      scale,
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
          label === "AGREE"
            ? "rgba(255,255,255,0.26)"
            : (colors.accent ?? "#E6DCCD"),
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
        fontSize: label === "I" ? 65 : label === "AM" ? 54 : 50,
        lineHeight: 1,
        fontWeight: 900,
        letterSpacing: label === "AGREE" ? 1.2 : 0,
      }}
    >
      {label}
    </div>
    <div
      style={{
        position: "absolute",
        left: 22,
        right: 22,
        bottom: -10,
        height: 18,
        borderRadius: 7,
        backgroundColor: label === "AGREE" ? colors.green : colors.ink,
        opacity: 0.88,
      }}
    />
    {label === "AGREE" ? (
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: -52,
          minWidth: 142,
          height: 46,
          padding: "0 18px",
          borderRadius: 15,
          border: `3px solid ${colors.red}`,
          backgroundColor: colors.surface,
          color: colors.red,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: SANS,
          fontSize: 21,
          fontWeight: 900,
          letterSpacing: 2.2,
          opacity: showVerbTab,
          translate: "-50% 0",
          scale: 0.9 + showVerbTab * 0.1,
          boxShadow: "0 12px 24px rgba(168,84,72,0.13)",
          whiteSpace: "nowrap",
        }}
      >
        VERB
      </div>
    ) : null}
  </Interactive.Div>
);

export const Scanner: React.FC<{
  frame: number;
  active: number;
  stopped: number;
  opacity: number;
}> = ({ frame, active, stopped, opacity }) => (
  <Interactive.Div
    name="Grammar scanner mechanism"
    style={{
      position: "absolute",
      left: 150,
      top: 535,
      width: 620,
      height: 262,
      opacity,
      zIndex: 22,
    }}
  >
    <svg
      width="620"
      height="262"
      viewBox="0 0 620 262"
      style={{ position: "absolute", inset: 0 }}
    >
      <path
        d="M26 250 V94 C26 36 74 18 126 18 H494 C546 18 594 36 594 94 V250"
        fill="none"
        stroke={colors.ink}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M52 250 V104 C52 68 82 52 128 52 H492 C538 52 568 68 568 104 V250"
        fill="none"
        stroke={colors.accent ?? "#E6DCCD"}
        strokeWidth="10"
        strokeLinecap="round"
      />
    </svg>
    <div
      style={{
        position: "absolute",
        left: 58,
        top: 70,
        width: 504,
        height: 10,
        borderRadius: 999,
        backgroundColor: colors.line,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: move(frame, [39, 58], [0, 474], workshopEaseInOut),
          top: -10,
          width: 30,
          height: 30,
          borderRadius: 10,
          backgroundColor: stopped > 0.1 ? colors.red : colors.clay,
          boxShadow:
            stopped > 0.1
              ? "0 0 0 8px rgba(168,84,72,0.09)"
              : "0 0 18px rgba(143,94,53,0.28)",
          opacity: active,
        }}
      />
    </div>
    <div
      style={{
        position: "absolute",
        left: move(frame, [39, 58], [70, 546], workshopEaseInOut),
        top: 94,
        width: 4,
        height: 150,
        borderRadius: 999,
        backgroundColor: stopped > 0.1 ? colors.red : colors.clay,
        boxShadow:
          stopped > 0.1
            ? "0 0 16px rgba(168,84,72,0.32)"
            : "0 0 16px rgba(143,94,53,0.28)",
        opacity: active * 0.74,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 160,
        top: -16,
        width: 300,
        height: 58,
        borderRadius: 17,
        border: `3px solid ${stopped > 0.1 ? colors.red : colors.clay}`,
        backgroundColor: colors.surface,
        color: stopped > 0.1 ? colors.red : colors.clay,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: SANS,
        fontSize: 23,
        fontWeight: 900,
        letterSpacing: 1.8,
        opacity: active,
        boxShadow: "0 12px 26px rgba(44,44,36,0.09)",
      }}
    >
      {stopped > 0.1 ? "AGREE = VERB" : "EXPECTS: STATE"}
    </div>
  </Interactive.Div>
);

export const GuideCharacter: React.FC<{
  frame: number;
  opacity: number;
  endProgress: number;
  left?: number;
  top?: number;
  errorWindow?: readonly number[];
  confirmationWindow?: readonly number[];
}> = ({
  frame,
  opacity,
  endProgress,
  left = 630,
  top = 1002,
  errorWindow = [57, 66, 88, 97],
  confirmationWindow = [191, 204, 229, 240],
}) => {
  const errorReaction = move(
    frame,
    errorWindow,
    [0, 1, 1, 0],
    workshopEaseInOut,
  );
  const confirmation = move(
    frame,
    confirmationWindow,
    [0, 1, 1, 0],
    workshopEaseInOut,
  );

  return (
    <Interactive.Div
      name="Original Nexas workshop guide"
      style={{
        position: "absolute",
        left,
        top,
        width: 170,
        height: 315,
        opacity: opacity * (1 - endProgress * 0.72),
        translate: `0px ${errorReaction * 7 - confirmation * 8}px`,
        zIndex: 34,
      }}
    >
      <Interactive.Div
        name="Guide head"
        style={{
          position: "absolute",
          left: 40,
          top: 0,
          width: 98,
          height: 108,
          borderRadius: "44px 44px 38px 38px",
          border: `4px solid ${colors.ink}`,
          backgroundColor: "#E6DCCD",
          rotate: `${errorReaction * -5 + confirmation * 4}deg`,
          transformOrigin: "50% 88%",
          boxShadow: "0 12px 22px rgba(44,44,36,0.09)",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -3,
            top: -4,
            width: 104,
            height: 40,
            borderRadius: "42px 42px 18px 18px",
            backgroundColor: colors.ink,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 26,
            top: 55,
            width: 8,
            height: 8,
            borderRadius: "50%",
            backgroundColor: colors.ink,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 26,
            top: 55,
            width: 8,
            height: 8,
            borderRadius: "50%",
            backgroundColor: colors.ink,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 39,
            top: 78,
            width: 20,
            height: 6,
            borderRadius: 999,
            backgroundColor: errorReaction > 0.4 ? colors.red : colors.inkSoft,
            rotate: `${errorReaction * -9 + confirmation * 12}deg`,
          }}
        />
      </Interactive.Div>
      <Interactive.Div
        name="Guide work coat"
        style={{
          position: "absolute",
          left: 25,
          top: 102,
          width: 130,
          height: 180,
          borderRadius: "34px 34px 26px 26px",
          border: `4px solid ${colors.ink}`,
          backgroundColor: colors.green,
          boxShadow: "0 18px 32px rgba(44,44,36,0.1)",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 0,
            width: 4,
            height: "100%",
            backgroundColor: "rgba(255,255,255,0.36)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 17,
            top: 62,
            width: 36,
            height: 44,
            border: "3px solid rgba(255,255,255,0.62)",
            borderRadius: 11,
          }}
        />
      </Interactive.Div>
      <Interactive.Div
        name="Guide control arm"
        style={{
          position: "absolute",
          left: 28,
          top: 132,
          width: 30,
          height: 126,
          borderRadius: 999,
          border: `4px solid ${colors.ink}`,
          backgroundColor: "#E6DCCD",
          rotate: `${-24 - confirmation * 54 + errorReaction * 12}deg`,
          transformOrigin: "50% 16px",
        }}
      />
      <Interactive.Div
        name="Guide lever"
        style={{
          position: "absolute",
          left: -1,
          top: 230,
          width: 62,
          height: 18,
          borderRadius: 999,
          backgroundColor: colors.ink,
          rotate: `${confirmation * 16}deg`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -14,
            top: -10,
            width: 34,
            height: 34,
            borderRadius: "50%",
            backgroundColor: confirmation > 0.25 ? colors.green : colors.clay,
            border: `4px solid ${colors.ink}`,
          }}
        />
      </Interactive.Div>
      <div
        style={{
          position: "absolute",
          left: 38,
          bottom: 0,
          width: 44,
          height: 42,
          borderRadius: "12px 12px 4px 4px",
          backgroundColor: colors.ink,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 10,
          bottom: 0,
          width: 44,
          height: 42,
          borderRadius: "12px 12px 4px 4px",
          backgroundColor: colors.ink,
        }}
      />
    </Interactive.Div>
  );
};

export const LessonText: React.FC<{
  children: ReactNode;
  name: string;
  top: number;
  opacity: number;
  color?: string;
  size?: number;
  supporting?: boolean;
  style?: CSSProperties;
}> = ({
  children,
  name,
  top,
  opacity,
  color = colors.ink,
  size = 70,
  supporting = false,
  style,
}) => (
  <Interactive.Div
    name={name}
    style={{
      position: "absolute",
      left: 96,
      top,
      width: 700,
      color,
      fontFamily: supporting ? SANS : SERIF,
      fontSize: size,
      lineHeight: supporting ? 1.18 : 1.05,
      fontWeight: supporting ? 800 : 700,
      letterSpacing: supporting ? -0.7 : -2.4,
      opacity,
      zIndex: 52,
      ...style,
    }}
  >
    {children}
  </Interactive.Div>
);

const RailButton: React.FC<{ top: number; glyph: string }> = ({
  top,
  glyph,
}) => (
  <div
    style={{
      position: "absolute",
      right: 32,
      top,
      width: 86,
      textAlign: "center",
      color: "white",
      fontFamily: SANS,
      fontSize: 19,
      fontWeight: 800,
    }}
  >
    <div
      style={{
        width: 64,
        height: 64,
        margin: "0 auto 8px",
        borderRadius: "50%",
        backgroundColor: "rgba(16,16,16,0.72)",
        border: "2px solid rgba(255,255,255,0.8)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 29,
      }}
    >
      {glyph}
    </div>
    12K
  </div>
);

export const PlatformReviewOverlay: React.FC = () => (
  <Interactive.Div
    name="TikTok and Reels platform review overlay"
    style={{
      position: "absolute",
      inset: 0,
      zIndex: 100,
      pointerEvents: "none",
      fontFamily: SANS,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        height: 205,
        background: "linear-gradient(180deg, rgba(0,0,0,0.64), rgba(0,0,0,0))",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 276,
        top: 76,
        color: "rgba(255,255,255,0.72)",
        fontSize: 26,
        fontWeight: 800,
      }}
    >
      Following
    </div>
    <div
      style={{
        position: "absolute",
        left: 500,
        top: 76,
        color: "white",
        fontSize: 28,
        fontWeight: 900,
      }}
    >
      For You
    </div>
    <div
      style={{
        position: "absolute",
        left: 497,
        top: 118,
        width: 92,
        height: 4,
        borderRadius: 999,
        backgroundColor: "white",
      }}
    />
    <RailButton top={720} glyph="♥" />
    <RailButton top={850} glyph="●" />
    <RailButton top={980} glyph="↗" />
    <RailButton top={1110} glyph="♫" />
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 470,
        background: "linear-gradient(0deg, rgba(0,0,0,0.82), rgba(0,0,0,0))",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 34,
        bottom: 258,
        color: "white",
        fontSize: 25,
        fontWeight: 900,
      }}
    >
      @nexaswork
    </div>
    <div
      style={{
        position: "absolute",
        left: 34,
        bottom: 206,
        width: 680,
        color: "white",
        fontSize: 22,
        lineHeight: 1.3,
      }}
    >
      One grammar rule, shown clearly. #learnenglish
    </div>
    <div
      style={{
        position: "absolute",
        left: 34,
        bottom: 146,
        color: "white",
        fontSize: 21,
        fontWeight: 800,
      }}
    >
      ♫ original sound · Nexas Work
    </div>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 104,
        borderTop: "1px solid rgba(255,255,255,0.2)",
        backgroundColor: "rgba(0,0,0,0.92)",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 60,
        top: 160,
        width: 860,
        height: 1290,
        border: "3px dashed rgba(93,112,82,0.72)",
        borderRadius: 30,
      }}
    />
  </Interactive.Div>
);
