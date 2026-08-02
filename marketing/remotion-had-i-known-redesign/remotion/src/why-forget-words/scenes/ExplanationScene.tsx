import { Interactive, interpolate, useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { Eyebrow, PaperPanel, SceneShell, ease, progress } from "../shared";

const isolatedItems = [
  ["abandon", "leave"],
  ["recover", "get back"],
  ["glimpse", "quick look"],
] as const;

const connectedItems = ["a plan", "a building", "hope"] as const;

export const ExplanationScene: React.FC = () => {
  const frame = useCurrentFrame();
  const headlineIn = progress(frame, 0, 9);
  const panelsIn = progress(frame, 7, 20);
  const linksIn = progress(frame, 34, 61);
  const transition = progress(frame, 62, 81);

  return (
    <SceneShell name="Explanation scene">
      <Interactive.Div
        name="Your brain needs connections headline"
        style={{
          position: "absolute",
          left: 78,
          right: 78,
          top: 218,
          opacity: headlineIn * (1 - transition),
          transform: `translateY(${interpolate(headlineIn, [0, 1], [18, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          })}px)`,
        }}
      >
        <div
          style={{
            color: colors.ink,
            fontSize: 88,
            lineHeight: 0.98,
            fontWeight: 700,
            letterSpacing: -4.4,
          }}
        >
          Your brain needs
        </div>
        <div
          style={{
            marginTop: 8,
            color: colors.green,
            fontSize: 102,
            lineHeight: 0.96,
            fontWeight: 700,
            letterSpacing: -5.2,
          }}
        >
          connections.
        </div>
      </Interactive.Div>

      <PaperPanel
        name="Translation-only panel"
        style={{
          left: 76,
          top: 550,
          width: 444,
          height: 920,
          opacity: panelsIn * (1 - transition),
          transform: `translateX(${interpolate(panelsIn, [0, 1], [-28, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          })}px)`,
        }}
      >
        <div style={{ padding: "38px 34px 0" }}>
          <Eyebrow color={colors.red}>Translation only</Eyebrow>
          <div
            style={{
              marginTop: 18,
              color: colors.ink,
              fontSize: 45,
              lineHeight: 1.04,
              fontWeight: 700,
              letterSpacing: -1.8,
            }}
          >
            Three lonely definitions
          </div>
        </div>

        <div style={{ position: "absolute", left: 28, right: 28, top: 210, display: "grid", gap: 34 }}>
          {isolatedItems.map(([word, meaning], index) => {
            const itemIn = progress(frame, 13 + index * 5, 24 + index * 5);
            return (
              <div
                key={word}
                style={{
                  height: 150,
                  padding: "24px 24px",
                  borderRadius: 24,
                  border: `1px solid ${colors.line}`,
                  backgroundColor: colors.canvas,
                  opacity: itemIn * (1 - linksIn * 0.35),
                  transform: `translateY(${(1 - itemIn) * 16}px)`,
                }}
              >
                <div style={{ color: colors.ink, fontSize: 36, lineHeight: 1, fontWeight: 700 }}>{word}</div>
                <div style={{ marginTop: 17, display: "flex", alignItems: "center", gap: 13 }}>
                  <div style={{ width: 28, height: 2, backgroundColor: colors.red, opacity: 0.62 }} />
                  <div style={{ color: colors.inkSoft, fontSize: 30, lineHeight: 1, fontWeight: 400 }}>{meaning}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            position: "absolute",
            left: 32,
            right: 32,
            bottom: 34,
            paddingTop: 22,
            borderTop: `1px solid ${colors.line}`,
            color: colors.red,
            fontSize: 26,
            lineHeight: 1.2,
            fontWeight: 700,
          }}
        >
          No situation. No retrieval path.
        </div>
      </PaperPanel>

      <PaperPanel
        name="Connected-usage panel"
        style={{
          left: 560,
          top: 550,
          width: 444,
          height: 920,
          borderColor: colors.green,
          opacity: panelsIn * (1 - transition * 0.9),
          transform: `translateX(${interpolate(panelsIn, [0, 1], [28, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          })}px)`,
        }}
      >
        <div style={{ padding: "38px 34px 0" }}>
          <Eyebrow color={colors.green}>Connected usage</Eyebrow>
          <div
            style={{
              marginTop: 18,
              color: colors.ink,
              fontSize: 45,
              lineHeight: 1.04,
              fontWeight: 700,
              letterSpacing: -1.8,
            }}
          >
            One word, many cues
          </div>
        </div>

        <svg width="444" height="920" viewBox="0 0 444 920" style={{ position: "absolute", left: 0, top: 0 }}>
          {[
            "M222 422 C168 392 138 338 117 286",
            "M222 422 C276 392 306 338 327 286",
            "M222 422 C222 535 222 640 222 741",
          ].map((path) => (
            <path
              key={path}
              d={path}
              fill="none"
              stroke={colors.green}
              strokeWidth="4"
              strokeLinecap="round"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={1 - linksIn}
              opacity={0.78}
            />
          ))}
        </svg>

        {connectedItems.map((text, index) => {
          const positions = [
            { left: 22, top: 245 },
            { left: 232, top: 245 },
            { left: 117, top: 700 },
          ] as const;
          const itemIn = progress(frame, 42 + index * 7, 52 + index * 7);
          return (
            <div
              key={text}
              style={{
                position: "absolute",
                left: positions[index].left,
                top: positions[index].top,
                width: index === 2 ? 210 : 190,
                minHeight: 82,
                padding: "20px 14px",
                borderRadius: 20,
                border: `1px solid ${colors.green}`,
                backgroundColor: colors.greenSoft,
                color: colors.ink,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                fontSize: 30,
                lineHeight: 1.08,
                fontWeight: 700,
                opacity: itemIn,
                transform: `scale(${0.96 + itemIn * 0.04})`,
              }}
            >
              {text}
            </div>
          );
        })}
      </PaperPanel>

      <Interactive.Div
        name="Persistent abandon match-cut card"
        style={{
          position: "absolute",
          left: interpolate(transition, [0, 1], [662, 350], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          }),
          top: interpolate(transition, [0, 1], [925, 832], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          }),
          width: interpolate(transition, [0, 1], [240, 380], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          }),
          height: interpolate(transition, [0, 1], [94, 126], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          }),
          borderRadius: interpolate(transition, [0, 1], [24, 30], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          backgroundColor: colors.green,
          color: colors.white,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 18px 40px rgba(93, 112, 82, 0.22)",
          fontSize: interpolate(transition, [0, 1], [36, 52], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          lineHeight: 1,
          fontWeight: 700,
          zIndex: 20,
        }}
      >
        abandon
      </Interactive.Div>
    </SceneShell>
  );
};
