import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SceneShell, clamp } from "../shared";

const MiniCard: React.FC<{ text: string; left: number; top: number; active?: boolean; opacity?: number }> = ({
  text,
  left,
  top,
  active = false,
  opacity = 1,
}) => (
  <div
    style={{
      position: "absolute",
      left,
      top,
      minWidth: active ? 190 : 150,
      padding: active ? "18px 22px" : "16px 20px",
      borderRadius: 16,
      border: active ? "2px solid rgba(34,197,94,0.72)" : "1px solid rgba(148,163,184,0.22)",
      backgroundColor: active ? "rgba(34,197,94,0.12)" : "rgba(15,23,42,0.82)",
      color: active ? "#F8FAFC" : "#94A3B8",
      boxShadow: active ? "0 0 28px rgba(34,197,94,0.18)" : "none",
      textAlign: "center",
      fontSize: active ? 26 : 29,
      lineHeight: 1.05,
      fontWeight: 800,
      opacity,
    }}
  >
    {text}
  </div>
);

export const ExplanationScene: React.FC = () => {
  const frame = useCurrentFrame();
  const lineProgress = clamp((frame - 31) / 36);
  const rightPulse = 1 + Math.sin(Math.max(0, frame - 54) / 8) * 0.012;

  return (
    <SceneShell name="Explanation scene">
      <Interactive.Div
        name="Explanation headline"
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: 190,
          textAlign: "center",
          opacity: interpolate(frame, [0, 7, 94, 104], [0.78, 1, 1, 0.42], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: [
              Easing.bezier(0.16, 1, 0.3, 1),
              Easing.linear,
              Easing.bezier(0.4, 0, 1, 1),
            ],
          }),
          translate: interpolate(frame, [0, 14, 94, 104], ["0px 22px", "0px 0px", "0px 0px", "0px -28px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <div style={{ color: "#CBD5E1", fontSize: 56, lineHeight: 1.04, fontWeight: 800, letterSpacing: -0.8 }}>
          Your brain remembers
        </div>
        <div
          style={{
            marginTop: 12,
            color: "#22C55E",
            fontSize: 126,
            lineHeight: 0.94,
            fontWeight: 950,
            letterSpacing: -6,
            textShadow: "0 0 42px rgba(34,197,94,0.22)",
          }}
        >
          CONNECTIONS
        </div>
        <div style={{ marginTop: 15, color: "#F8FAFC", fontSize: 56, lineHeight: 1, fontWeight: 850, letterSpacing: -1 }}>
          not isolated words.
        </div>
      </Interactive.Div>

      <Interactive.Div
        name="Isolated words panel"
        style={{
          position: "absolute",
          left: 72,
          top: 620,
          width: 434,
          height: 890,
          borderRadius: 34,
          border: "1px solid rgba(148,163,184,0.18)",
          backgroundColor: "rgba(17,24,39,0.74)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.035)",
          opacity: interpolate(frame, [6, 17, 82, 98], [0, 1, 1, 0.48], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [6, 22], ["-42px 0px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <div style={{ paddingTop: 34, textAlign: "center", color: "#94A3B8", fontSize: 22, fontWeight: 900, letterSpacing: 4 }}>
          ISOLATED
        </div>
        <MiniCard text="break" left={128} top={148} opacity={0.82} />
        <MiniCard text="sharp" left={58} top={378} opacity={0.64} />
        <MiniCard text="run" left={206} top={608} opacity={0.46} />
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            style={{
              position: "absolute",
              left: 206 + (index - 1) * 76,
              top: 279 + index * 220,
              width: 9,
              height: 9,
              borderRadius: 999,
              backgroundColor: "#64748B",
              opacity: 0.42,
            }}
          />
        ))}
      </Interactive.Div>

      <Interactive.Div
        name="Connected phrases panel"
        style={{
          position: "absolute",
          left: 574,
          top: 620,
          width: 434,
          height: 890,
          borderRadius: 34,
          border: "1px solid rgba(34,197,94,0.42)",
          backgroundColor: "rgba(17,24,39,0.88)",
          boxShadow: "0 30px 90px rgba(0,0,0,0.28), 0 0 42px rgba(34,197,94,0.1), inset 0 1px 0 rgba(255,255,255,0.05)",
          opacity: interpolate(frame, [10, 23], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [10, 26, 86, 104], ["42px 0px", "0px 0px", "0px 0px", "0px -24px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          scale: interpolate(frame, [86, 104], [rightPulse, 1.04], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        <div style={{ paddingTop: 34, textAlign: "center", color: "#22C55E", fontSize: 22, fontWeight: 900, letterSpacing: 4 }}>
          CONNECTED
        </div>
        <svg width="434" height="810" viewBox="0 0 434 810" style={{ position: "absolute", left: 0, top: 80 }}>
          {[
            [217, 332, 217, 175],
            [217, 332, 110, 553],
            [217, 332, 323, 645],
          ].map(([x1, y1, x2, y2], index) => (
            <line
              key={index}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={index === 0 ? "#60A5FA" : "#22C55E"}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="1"
              strokeDashoffset={1 - lineProgress}
              pathLength="1"
              opacity={0.78}
            />
          ))}
          {[0, 1, 2].map((index) => (
            <circle key={index} cx={217} cy={332} r={12 + index * 5} fill="none" stroke="#22C55E" opacity={0.32 - index * 0.08} />
          ))}
        </svg>
        <MiniCard text="break" left={118} top={342} active />
        <MiniCard text="break a habit" left={109} top={164} active opacity={clamp((frame - 38) / 10)} />
        <MiniCard text="coffee break" left={18} top={558} active opacity={clamp((frame - 48) / 10)} />
        <MiniCard text="break the news" left={214} top={650} active opacity={clamp((frame - 58) / 10)} />
      </Interactive.Div>

      <div
        style={{
          position: "absolute",
          left: 517,
          top: 1000,
          color: "#64748B",
          fontSize: 26,
          fontWeight: 900,
          opacity: interpolate(frame, [15, 24, 82, 94], [0, 1, 1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        VS
      </div>
    </SceneShell>
  );
};
