import { Easing, Interactive, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SceneShell, clamp } from "../shared";

const CheckIcon: React.FC = () => (
  <div
    style={{
      width: 46,
      height: 46,
      borderRadius: 15,
      backgroundColor: "rgba(34,197,94,0.16)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#22C55E",
      fontSize: 28,
      fontWeight: 950,
    }}
  >
    ✓
  </div>
);

export const PayoffScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = spring({ frame, fps, config: { damping: 18, mass: 0.8, stiffness: 150 } });
  const fill = clamp((frame - 12) / 20);

  return (
    <SceneShell name="Brand payoff scene">
      <Interactive.Div
        name="Brand payoff headline"
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          top: 174,
          textAlign: "center",
          opacity: interpolate(frame, [0, 7], [0.72, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          translate: interpolate(frame, [0, 11], ["0px 24px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <div style={{ color: "#F8FAFC", fontSize: 64, lineHeight: 1.08, fontWeight: 850, letterSpacing: -2.2 }}>
          Nexas Work helps you
        </div>
        <div
          style={{
            marginTop: 8,
            color: "#22C55E",
            fontSize: 76,
            lineHeight: 1,
            fontWeight: 950,
            letterSpacing: -3.5,
            textShadow: "0 0 38px rgba(34,197,94,0.2)",
          }}
        >
          learn that way.
        </div>
      </Interactive.Div>

      <Interactive.Div
        name="Nexas learning dashboard card"
        style={{
          position: "absolute",
          left: 90,
          top: 490,
          width: 900,
          height: 900,
          borderRadius: 42,
          border: "1px solid rgba(148,163,184,0.24)",
          backgroundColor: "rgba(17,24,39,0.97)",
          boxShadow: "0 42px 110px rgba(0,0,0,0.42), 0 0 52px rgba(34,197,94,0.08), inset 0 1px 0 rgba(255,255,255,0.07)",
          overflow: "hidden",
          opacity: cardIn,
          scale: 0.9 + cardIn * 0.1,
          translate: `0px ${(1 - cardIn) * 86}px`,
        }}
      >
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 8, backgroundColor: "#22C55E" }} />

        <div style={{ padding: "58px 62px 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ color: "#94A3B8", fontSize: 20, fontWeight: 900, letterSpacing: 3.5 }}>TODAY'S MEMORY MAP</div>
              <div style={{ marginTop: 11, color: "#F8FAFC", fontSize: 52, lineHeight: 1, fontWeight: 900, letterSpacing: -1.8 }}>
                Words in context
              </div>
            </div>
            <div
              style={{
                width: 104,
                height: 104,
                borderRadius: 999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: `conic-gradient(#22C55E ${fill * 78}%, rgba(148,163,184,0.16) 0)`,
              }}
            >
              <div
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: 999,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "#111827",
                  color: "#F8FAFC",
                  fontSize: 27,
                  fontWeight: 900,
                }}
              >
                {Math.round(fill * 78)}%
              </div>
            </div>
          </div>

          <div style={{ marginTop: 48, height: 12, borderRadius: 999, backgroundColor: "rgba(148,163,184,0.14)", overflow: "hidden" }}>
            <div style={{ width: `${fill * 78}%`, height: "100%", borderRadius: 999, backgroundColor: "#22C55E", boxShadow: "0 0 22px rgba(34,197,94,0.42)" }} />
          </div>

          <div style={{ marginTop: 50, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            <div
              style={{
                minHeight: 178,
                padding: "30px 28px",
                borderRadius: 28,
                border: "1px solid rgba(34,197,94,0.24)",
                backgroundColor: "rgba(34,197,94,0.08)",
              }}
            >
              <div style={{ color: "#22C55E", fontSize: 48, fontWeight: 950 }}>7</div>
              <div style={{ marginTop: 7, color: "#CBD5E1", fontSize: 25, lineHeight: 1.2, fontWeight: 750 }}>words connected</div>
            </div>
            <div
              style={{
                minHeight: 178,
                padding: "30px 28px",
                borderRadius: 28,
                border: "1px solid rgba(96,165,250,0.24)",
                backgroundColor: "rgba(96,165,250,0.07)",
              }}
            >
              <div style={{ color: "#60A5FA", fontSize: 48, fontWeight: 950 }}>2</div>
              <div style={{ marginTop: 7, color: "#CBD5E1", fontSize: 25, lineHeight: 1.2, fontWeight: 750 }}>mistakes ready</div>
            </div>
          </div>

          <div
            style={{
              marginTop: 26,
              padding: "30px 30px",
              borderRadius: 28,
              border: "1px solid rgba(148,163,184,0.16)",
              backgroundColor: "rgba(15,23,42,0.74)",
              display: "flex",
              alignItems: "center",
              gap: 22,
            }}
          >
            <CheckIcon />
            <div style={{ flex: 1 }}>
              <div style={{ color: "#94A3B8", fontSize: 18, fontWeight: 900, letterSpacing: 2.5 }}>NEXT STEP</div>
              <div style={{ marginTop: 8, color: "#F8FAFC", fontSize: 31, lineHeight: 1, fontWeight: 850 }}>Review “break” in 3 phrases</div>
            </div>
          </div>

          <div
            style={{
              marginTop: 34,
              height: 104,
              borderRadius: 26,
              backgroundColor: "#22C55E",
              color: "#07130B",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 18,
              boxShadow: "0 22px 54px rgba(34,197,94,0.2)",
              fontSize: 32,
              fontWeight: 950,
              letterSpacing: -0.5,
              scale: interpolate(frame, [17, 26, 33, 44], [0.96, 1.025, 1, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              }),
            }}
          >
            Continue in context <span style={{ fontSize: 42, lineHeight: 1 }}>→</span>
          </div>

          <div style={{ marginTop: 34, textAlign: "center", color: "#94A3B8", fontSize: 22, lineHeight: 1.3, fontWeight: 700 }}>
            Stop memorising lists. Build usable language.
          </div>
        </div>
      </Interactive.Div>
    </SceneShell>
  );
};
