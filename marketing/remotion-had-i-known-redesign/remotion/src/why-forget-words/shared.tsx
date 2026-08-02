import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Interactive,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SANS, SERIF } from "../fonts";
import { colors } from "../theme";

export const ease = Easing.bezier(0.22, 1, 0.36, 1);

export const clamp = (value: number) => Math.max(0, Math.min(1, value));

export const progress = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

export const SceneShell: React.FC<{
  children: ReactNode;
  name: string;
  showBrand?: boolean;
}> = ({ children, name, showBrand = true }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const parallax = interpolate(frame, [0, durationInFrames - 1], [0, -8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

  return (
    <AbsoluteFill
      name={name}
      style={{
        backgroundColor: colors.canvas,
        color: colors.ink,
        fontFamily: SANS,
        overflow: "hidden",
      }}
    >
      <Interactive.Div
        name={`${name} editorial backdrop`}
        style={{
          position: "absolute",
          left: -250,
          top: 1170 + parallax,
          width: 720,
          height: 720,
          borderRadius: "50%",
          border: `2px solid ${colors.line}`,
          opacity: 0.38,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -280,
          top: 1420 - parallax,
          width: 620,
          height: 620,
          borderRadius: "50%",
          backgroundColor: colors.greenSoft,
          opacity: 0.64,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 78,
          right: 78,
          top: 158,
          height: 1,
          backgroundColor: colors.line,
        }}
      />
      {showBrand ? <BrandLockup /> : null}
      {children}
    </AbsoluteFill>
  );
};

export const BrandLockup: React.FC<{
  prominent?: boolean;
  centered?: boolean;
  style?: CSSProperties;
}> = ({ prominent = false, centered = false, style }) => (
  <Interactive.Div
    name={prominent ? "Prominent Nexas Work logo" : "Nexas Work logo"}
    style={{
      position: "absolute",
      left: centered ? "50%" : 78,
      top: prominent ? 72 : 58,
      display: "flex",
      alignItems: "center",
      gap: prominent ? 20 : 14,
      transform: centered ? "translateX(-50%)" : undefined,
      zIndex: 40,
      ...style,
    }}
  >
    <Img
      src={staticFile("brand/nexas-emblem.png")}
      style={{
        width: prominent ? 68 : 50,
        height: prominent ? 68 : 50,
        objectFit: "contain",
      }}
    />
    <div
      style={{
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: prominent ? 43 : 29,
        lineHeight: 1,
        fontWeight: 700,
        letterSpacing: prominent ? -1.4 : -0.6,
        whiteSpace: "nowrap",
      }}
    >
      Nexas Work
    </div>
  </Interactive.Div>
);

export const Eyebrow: React.FC<{ children: ReactNode; color?: string }> = ({
  children,
  color = colors.clay,
}) => (
  <div
    style={{
      color,
      fontSize: 24,
      lineHeight: 1,
      fontWeight: 700,
      letterSpacing: 3.1,
      textTransform: "uppercase",
    }}
  >
    {children}
  </div>
);

export const PaperPanel: React.FC<{
  children: ReactNode;
  name: string;
  style?: CSSProperties;
}> = ({ children, name, style }) => (
  <Interactive.Div
    name={name}
    style={{
      position: "absolute",
      borderRadius: 36,
      border: `1px solid ${colors.line}`,
      backgroundColor: colors.surface,
      boxShadow: "0 24px 70px rgba(44, 44, 36, 0.08)",
      overflow: "hidden",
      ...style,
    }}
  >
    {children}
  </Interactive.Div>
);

const networkCards = [
  { text: "recover", left: 66, top: 142, width: 216, x: 174, y: 185 },
  { text: "glimpse", left: 614, top: 142, width: 216, x: 722, y: 185 },
  { text: "despite", left: 66, top: 555, width: 216, x: 174, y: 598 },
  { text: "barely", left: 614, top: 555, width: 216, x: 722, y: 598 },
] as const;

const networkPaths = [
  "M448 388 C358 330 296 257 174 185",
  "M448 388 C538 330 600 257 722 185",
  "M448 388 C356 450 292 525 174 598",
  "M448 388 C540 450 604 525 722 598",
] as const;

export const MemoryNetworkPanel: React.FC<{
  frame: number;
  state: "build" | "disconnect";
}> = ({ frame, state }) => {
  const built = progress(frame, 0, 18);
  const disconnect = state === "disconnect" ? progress(frame, 3, 25) : 0;
  const linkStrength = state === "disconnect" ? 1 - disconnect : built;
  const cardStrength = state === "disconnect" ? 1 - disconnect * 0.78 : progress(frame, 2, 16);
  const cameraScale =
    state === "build"
      ? interpolate(frame, [0, 41], [0.985, 1.008], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: ease,
        })
      : interpolate(frame, [0, 41], [1.008, 1.018], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: ease,
        });

  return (
    <PaperPanel
      name={state === "build" ? "Connected memory network" : "Disconnected memory network"}
      style={{
        left: 92,
        top: 680,
        width: 896,
        height: 780,
        transform: `scale(${cameraScale})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 36,
          right: 36,
          top: 32,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Eyebrow color={state === "build" ? colors.green : colors.red}>
          {state === "build" ? "Memory network" : "Connections lost"}
        </Eyebrow>
        <div
          style={{
            color: state === "build" ? colors.green : colors.red,
            fontSize: 22,
            lineHeight: 1,
            fontWeight: 700,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {state === "build" ? "4 / 4 links" : `${Math.round(4 * linkStrength)} / 4 links`}
        </div>
      </div>

      <svg
        width="896"
        height="690"
        viewBox="0 0 896 690"
        style={{ position: "absolute", left: 0, top: 78, overflow: "visible" }}
      >
        {networkPaths.map((path, index) => (
          <g key={path}>
            <path
              d={path}
              fill="none"
              stroke={state === "build" ? colors.green : colors.red}
              strokeWidth="4"
              strokeLinecap="round"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={state === "disconnect" ? -disconnect : 1 - built}
              opacity={0.74 * linkStrength}
            />
            <circle
              cx={networkCards[index].x}
              cy={networkCards[index].y}
              r="7"
              fill={state === "build" ? colors.green : colors.red}
              opacity={linkStrength}
            />
          </g>
        ))}
      </svg>

      {networkCards.map((card, index) => {
        const xDirection = index % 2 === 0 ? -1 : 1;
        const yDirection = index < 2 ? -1 : 1;
        const initialOffsetX = (448 - card.x) * (1 - cardStrength) * 0.11;
        const initialOffsetY = (388 - card.y) * (1 - cardStrength) * 0.11;
        const disconnectX = disconnect * xDirection * 54;
        const disconnectY = disconnect * yDirection * 42;

        return (
          <Interactive.Div
            key={card.text}
            name={`${card.text} vocabulary card`}
            style={{
              position: "absolute",
              left: card.left,
              top: card.top + 78,
              width: card.width,
              height: 86,
              borderRadius: 22,
              border: `1px solid ${state === "disconnect" ? colors.line : colors.green}`,
              backgroundColor: colors.surface,
              color: state === "disconnect" ? colors.inkSoft : colors.ink,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: state === "build" ? "0 12px 28px rgba(93, 112, 82, 0.12)" : "none",
              fontSize: 38,
              lineHeight: 1,
              fontWeight: 700,
              opacity: state === "disconnect" ? 1 - disconnect * 0.82 : cardStrength,
              transform: `translate(${initialOffsetX + disconnectX}px, ${initialOffsetY + disconnectY}px) scale(${0.96 + cardStrength * 0.04})`,
            }}
          >
            {card.text}
          </Interactive.Div>
        );
      })}

      <Interactive.Div
        name="Persistent abandon word card"
        style={{
          position: "absolute",
          left: 328,
          top: 422,
          width: 240,
          height: 94,
          borderRadius: 24,
          backgroundColor: colors.green,
          color: colors.white,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 16px 34px rgba(93, 112, 82, 0.22)",
          fontSize: 36,
          lineHeight: 1,
          fontWeight: 700,
          opacity: state === "build" ? progress(frame, 0, 9) : 1,
          transform: `scale(${state === "build" ? 0.96 + progress(frame, 0, 9) * 0.04 : 1})`,
        }}
      >
        abandon
      </Interactive.Div>
    </PaperPanel>
  );
};
