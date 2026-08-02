import { Easing, Interactive, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SERIF } from "../../fonts";
import { SceneShell, clamp } from "../shared";

const PhraseCard: React.FC<{
  text: string;
  left: number;
  top: number;
  delay: number;
  frame: number;
}> = ({ text, left, top, delay, frame }) => {
  const { fps } = useVideoConfig();
  const progress = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, mass: 0.55, stiffness: 185 } });

  return (
    <Interactive.Div
      name={`${text} context phrase`}
      style={{
        position: "absolute",
        left,
        top,
        width: 360,
        minHeight: 116,
        padding: "30px 28px",
        borderRadius: 24,
        border: "2px solid rgba(34,197,94,0.56)",
        backgroundColor: "rgba(17,24,39,0.96)",
        color: "#F8FAFC",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3), 0 0 32px rgba(34,197,94,0.13)",
        textAlign: "center",
        fontSize: 35,
        lineHeight: 1.05,
        fontWeight: 850,
        opacity: progress,
        scale: 0.78 + progress * 0.22,
        translate: `0px ${(1 - progress) * 44}px`,
      }}
    >
      {text}
    </Interactive.Div>
  );
};

export const SolutionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const coreProgress = spring({ frame: Math.max(0, frame - 2), fps, config: { damping: 17, stiffness: 175 } });
  const lineProgress = clamp((frame - 9) / 28);

  return (
    <SceneShell name="Solution scene">
      <Interactive.Div
        name="Context equals memory headline"
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: 172,
          textAlign: "center",
          opacity: interpolate(frame, [0, 6, 51, 59], [0.78, 1, 1, 0.42], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [0, 11, 49, 59], ["0px 18px", "0px 0px", "0px 0px", "0px -34px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <div style={{ color: "#F8FAFC", fontFamily: SERIF, fontSize: 132, lineHeight: 0.95, fontWeight: 700, letterSpacing: -5 }}>
          Context
        </div>
        <div
          style={{
            marginTop: 8,
            color: "#22C55E",
            fontFamily: SERIF,
            fontSize: 124,
            lineHeight: 0.95,
            fontWeight: 700,
            letterSpacing: -5,
            textShadow: "0 0 46px rgba(34,197,94,0.24)",
          }}
        >
          <span style={{ color: "#60A5FA", fontFamily: "inherit", fontWeight: 500 }}>=</span> memory
        </div>
      </Interactive.Div>

      <Interactive.Div
        name="Connected context map"
        style={{
          position: "absolute",
          left: 0,
          top: 548,
          width: 1080,
          height: 1060,
          opacity: interpolate(frame, [0, 5, 52, 59], [0.74, 1, 1, 0.3], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [0, 12, 52, 59], [0.9, 1, 1, 0.92], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        <svg width="1080" height="1060" viewBox="0 0 1080 1060" style={{ position: "absolute", inset: 0 }}>
          <defs>
            <filter id="solutionGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {[
            [540, 520, 260, 220],
            [540, 520, 820, 220],
            [540, 520, 540, 850],
          ].map(([x1, y1, x2, y2], index) => (
            <line
              key={index}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={index === 1 ? "#60A5FA" : "#22C55E"}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="1"
              strokeDashoffset={1 - lineProgress}
              pathLength="1"
              opacity={0.82}
              filter="url(#solutionGlow)"
            />
          ))}
          {Array.from({ length: 3 }).map((_, index) => (
            <circle
              key={index}
              cx="540"
              cy="520"
              r={100 + index * 42 + Math.sin(frame / 7) * 8}
              fill="none"
              stroke="#22C55E"
              strokeWidth="3"
              opacity={0.2 - index * 0.05}
            />
          ))}
        </svg>

        <Interactive.Div
          name="Central word"
          style={{
            position: "absolute",
            left: 348,
            top: 446,
            width: 384,
            height: 148,
            borderRadius: 32,
            border: "3px solid #22C55E",
            backgroundColor: "#111827",
            color: "#F8FAFC",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 0 66px rgba(34,197,94,0.26), inset 0 0 0 1px rgba(255,255,255,0.06)",
            fontSize: 62,
            fontWeight: 950,
            letterSpacing: 5,
            opacity: coreProgress,
            scale: 0.72 + coreProgress * 0.28 + Math.sin(frame / 8) * 0.01,
          }}
        >
          BREAK
        </Interactive.Div>

        <PhraseCard text="break a habit" left={80} top={148} delay={6} frame={frame} />
        <PhraseCard text="coffee break" left={640} top={148} delay={14} frame={frame} />
        <PhraseCard text="break the news" left={360} top={800} delay={22} frame={frame} />
      </Interactive.Div>
    </SceneShell>
  );
};
