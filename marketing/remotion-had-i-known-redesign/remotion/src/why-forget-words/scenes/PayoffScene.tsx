import { Interactive, interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { colors } from "../../theme";
import { BrandLockup, Eyebrow, PaperPanel, SceneShell, ease, progress } from "../shared";

const CheckMark: React.FC = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
    <path d="M7 15.5L12.3 21L23 9" stroke={colors.green} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PayoffScene: React.FC = () => {
  const frame = useCurrentFrame();
  const brandIn = progress(frame, 0, 7);
  const cardIn = progress(frame, 0, 10);
  const contentIn = progress(frame, 3, 15);
  const progressFill = interpolate(progress(frame, 9, 28), [0, 1], [0, 76], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

  return (
    <SceneShell name="Nexas Work payoff scene" showBrand={false}>
      <BrandLockup
        prominent
        centered
        style={{
          opacity: brandIn,
          transform: `translateX(-50%) translateY(${(1 - brandIn) * 12}px)`,
        }}
      />

      <Interactive.Div
        name="Nexas Work payoff headline"
        style={{
          position: "absolute",
          left: 92,
          right: 92,
          top: 210,
          textAlign: "center",
          color: colors.ink,
          fontSize: 63,
          lineHeight: 1.04,
          fontWeight: 700,
          letterSpacing: -2.8,
          opacity: brandIn,
          transform: `translateY(${(1 - brandIn) * 16}px)`,
        }}
      >
        Nexas Work helps you
        <br />
        <span style={{ color: colors.green }}>learn this way.</span>
      </Interactive.Div>

      <PaperPanel
        name="Nexas next-step product card"
        style={{
          left: 88,
          top: 522,
          width: 904,
          height: 920,
          opacity: cardIn,
          transform: `translateY(${interpolate(cardIn, [0, 1], [46, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          })}px) scale(${0.985 + cardIn * 0.015})`,
        }}
      >
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 9, backgroundColor: colors.green }} />

        <div style={{ padding: "62px 62px 56px 70px", opacity: contentIn }}>
          <Eyebrow>Today&apos;s next step</Eyebrow>
          <div
            style={{
              marginTop: 20,
              maxWidth: 720,
              color: colors.ink,
              fontFamily: SERIF,
              fontSize: 65,
              lineHeight: 1.02,
              fontWeight: 700,
              letterSpacing: -2.5,
            }}
          >
            Use “abandon”
            <br />
            in context
          </div>

          <div style={{ marginTop: 48, display: "flex", gap: 16 }}>
            {["abandon a plan", "abandoned building", "abandon hope"].map((phrase, index) => (
              <div
                key={phrase}
                style={{
                  flex: 1,
                  minHeight: 106,
                  padding: "18px 14px",
                  borderRadius: 21,
                  border: `1px solid ${colors.line}`,
                  backgroundColor: index === 0 ? colors.greenSoft : colors.canvas,
                  color: colors.ink,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  fontSize: 28,
                  lineHeight: 1.12,
                  fontWeight: 700,
                }}
              >
                {phrase}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 48 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ color: colors.inkSoft, fontSize: 29, lineHeight: 1, fontWeight: 700 }}>Weekly progress</div>
              <div style={{ color: colors.green, fontSize: 29, lineHeight: 1, fontWeight: 700 }}>76%</div>
            </div>
            <div style={{ marginTop: 18, height: 13, borderRadius: 999, backgroundColor: colors.line, overflow: "hidden" }}>
              <div style={{ width: `${progressFill}%`, height: "100%", borderRadius: 999, backgroundColor: colors.green }} />
            </div>
          </div>

          <div style={{ marginTop: 44, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            {[
              { value: "3", label: "connections built", tone: colors.green },
              { value: "2", label: "mistakes ready", tone: colors.clay },
            ].map((metric) => (
              <div
                key={metric.label}
                style={{
                  minHeight: 138,
                  padding: "26px 28px",
                  borderRadius: 24,
                  border: `1px solid ${colors.line}`,
                  backgroundColor: colors.canvas,
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                }}
              >
                <div style={{ color: metric.tone, fontSize: 49, lineHeight: 1, fontWeight: 700 }}>{metric.value}</div>
                <div style={{ color: colors.inkSoft, fontSize: 28, lineHeight: 1.15, fontWeight: 700 }}>{metric.label}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: 32,
              minHeight: 112,
              padding: "0 32px",
              borderRadius: 25,
              backgroundColor: colors.green,
              color: colors.white,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 36,
              lineHeight: 1,
              fontWeight: 700,
            }}
          >
            <span>Continue practice</span>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 16,
                backgroundColor: colors.white,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CheckMark />
            </div>
          </div>
        </div>
      </PaperPanel>
    </SceneShell>
  );
};
