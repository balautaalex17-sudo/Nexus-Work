import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SANS } from "../fonts";

export const SceneShell: React.FC<{
  children: ReactNode;
  name: string;
  accent?: "green" | "blue";
}> = ({ children, name, accent = "green" }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill
      name={name}
      style={{
        backgroundColor: "#0B1020",
        color: "#F8FAFC",
        fontFamily: SANS,
        overflow: "hidden",
      }}
    >
      <Interactive.Div
        name={`${name} ambient glow`}
        style={{
          position: "absolute",
          left: -180,
          top: 490,
          width: 900,
          height: 900,
          borderRadius: 999,
          background:
            accent === "green"
              ? "radial-gradient(circle, rgba(34,197,94,0.16) 0%, rgba(34,197,94,0.04) 42%, rgba(11,16,32,0) 72%)"
              : "radial-gradient(circle, rgba(96,165,250,0.16) 0%, rgba(96,165,250,0.04) 42%, rgba(11,16,32,0) 72%)",
          filter: "blur(12px)",
          translate: interpolate(
            frame,
            [0, durationInFrames - 1],
            ["0px 0px", "80px -36px"],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.33, 1, 0.68, 1),
            },
          ),
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.24,
          backgroundImage:
            "linear-gradient(rgba(148,163,184,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.045) 1px, transparent 1px)",
          backgroundSize: "90px 90px",
          translate: interpolate(
            frame,
            [0, durationInFrames - 1],
            ["0px 0px", "-22px -16px"],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          ),
        }}
      />
      <BrandBug />
      {children}
      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          bottom: 68,
          height: 2,
          backgroundColor: "rgba(248,250,252,0.08)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${Math.min(100, Math.max(0, ((frame + 1) / durationInFrames) * 100))}%`,
            height: "100%",
            backgroundColor: accent === "green" ? "#22C55E" : "#60A5FA",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const BrandBug: React.FC = () => (
  <Interactive.Div
    name="Nexas Work brand bug"
    style={{
      position: "absolute",
      left: 80,
      top: 70,
      display: "flex",
      alignItems: "center",
      gap: 18,
      zIndex: 30,
    }}
  >
    <div
      style={{
        width: 48,
        height: 48,
        borderRadius: 15,
        backgroundColor: "#22C55E",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 0 34px rgba(34,197,94,0.35)",
      }}
    >
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <path d="M6 22V8l18 14V8" stroke="#0B1020" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
    <div style={{ fontSize: 25, lineHeight: 1, fontWeight: 800, letterSpacing: 1.4 }}>NEXAS WORK</div>
  </Interactive.Div>
);

export const WordCard: React.FC<{
  text: string;
  style?: CSSProperties;
  accent?: boolean;
  name?: string;
}> = ({ text, style, accent = false, name }) => (
  <Interactive.Div
    name={name ?? `${text} word card`}
    style={{
      position: "absolute",
      padding: "18px 28px",
      borderRadius: 18,
      border: accent ? "2px solid rgba(34,197,94,0.78)" : "1px solid rgba(148,163,184,0.28)",
      backgroundColor: accent ? "rgba(34,197,94,0.12)" : "rgba(17,24,39,0.9)",
      color: accent ? "#F8FAFC" : "#CBD5E1",
      boxShadow: accent
        ? "0 0 30px rgba(34,197,94,0.2), inset 0 0 0 1px rgba(255,255,255,0.04)"
        : "0 18px 55px rgba(0,0,0,0.24), inset 0 0 0 1px rgba(255,255,255,0.025)",
      fontSize: 34,
      fontWeight: 800,
      letterSpacing: 0.2,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {text}
  </Interactive.Div>
);

export const NetworkCore: React.FC<{ progress: number; dim?: boolean }> = ({ progress, dim = false }) => {
  const nodes = [
    [180, 90],
    [310, 60],
    [430, 125],
    [115, 220],
    [255, 190],
    [395, 250],
    [165, 360],
    [310, 335],
    [445, 390],
    [260, 475],
  ];
  const edges = [
    [0, 1],
    [1, 2],
    [0, 3],
    [0, 4],
    [1, 4],
    [2, 5],
    [3, 4],
    [3, 6],
    [4, 5],
    [4, 6],
    [4, 7],
    [5, 7],
    [5, 8],
    [6, 7],
    [6, 9],
    [7, 8],
    [7, 9],
  ];

  return (
    <svg width="560" height="560" viewBox="0 0 560 560" fill="none" style={{ overflow: "visible" }}>
      <defs>
        <filter id="networkGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="10" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d="M278 38C162 32 72 120 73 246c1 75 39 123 82 155 32 24 47 54 48 97h150c1-43 16-73 48-97 43-32 81-80 82-155C484 120 394 32 278 38Z"
        stroke={dim ? "rgba(148,163,184,0.24)" : "rgba(34,197,94,0.3)"}
        strokeWidth="5"
        strokeDasharray="1"
        strokeDashoffset={1 - progress}
        pathLength="1"
      />
      {edges.map(([from, to], index) => (
        <line
          key={`${from}-${to}`}
          x1={nodes[from][0]}
          y1={nodes[from][1]}
          x2={nodes[to][0]}
          y2={nodes[to][1]}
          stroke={dim ? "rgba(148,163,184,0.18)" : index % 3 === 0 ? "#60A5FA" : "#22C55E"}
          strokeWidth={index % 3 === 0 ? 3 : 4}
          strokeLinecap="round"
          opacity={Math.max(0.08, progress * (dim ? 0.38 : 0.72))}
          strokeDasharray="1"
          strokeDashoffset={1 - progress}
          pathLength="1"
        />
      ))}
      {nodes.map(([x, y], index) => {
        const nodeProgress = Math.max(0, Math.min(1, progress * 1.4 - index * 0.055));
        return (
          <g key={`${x}-${y}`} opacity={Math.max(0.1, nodeProgress)}>
            <circle
              cx={x}
              cy={y}
              r={dim ? 9 : 13}
              fill={index % 3 === 0 ? "#60A5FA" : "#22C55E"}
              filter={dim ? undefined : "url(#networkGlow)"}
            />
            {!dim && <circle cx={x} cy={y} r={5} fill="#F8FAFC" />}
          </g>
        );
      })}
    </svg>
  );
};

export const clamp = (value: number) => Math.max(0, Math.min(1, value));
