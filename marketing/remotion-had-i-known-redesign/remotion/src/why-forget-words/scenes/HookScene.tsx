import { Easing, Interactive, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SERIF } from "../../fonts";
import { NetworkCore, SceneShell, WordCard, clamp } from "../shared";

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const networkProgress = clamp(frame / 24);
  const entrance = spring({ frame, fps, config: { damping: 18, mass: 0.7, stiffness: 160 } });
  const exit = interpolate(frame, [34, 44], [1, 0.35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.4, 0, 1, 1),
  });

  const cards = [
    { text: "glimpse", left: 92, top: 910, rotate: -8, delay: 1, x: -24, y: -18 },
    { text: "achieve", left: 694, top: 870, rotate: 7, delay: 4, x: 24, y: -22 },
    { text: "barely", left: 72, top: 1290, rotate: 6, delay: 7, x: -20, y: 20 },
    { text: "recover", left: 706, top: 1325, rotate: -7, delay: 10, x: 20, y: 22 },
    { text: "despite", left: 370, top: 1460, rotate: 3, delay: 13, x: 0, y: 25 },
  ];

  return (
    <SceneShell name="Hook scene">
      <Interactive.Div
        name="Hook headline"
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: 204,
          textAlign: "center",
          opacity: interpolate(frame, [0, 5, 35, 44], [0.82, 1, 1, 0.35], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: [
              Easing.bezier(0.16, 1, 0.3, 1),
              Easing.linear,
              Easing.bezier(0.4, 0, 1, 1),
            ],
          }),
          translate: interpolate(frame, [0, 14, 34, 44], ["0px 12px", "0px 0px", "0px 0px", "0px -38px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <div style={{ color: "#CBD5E1", fontSize: 68, lineHeight: 1, fontWeight: 700, letterSpacing: -1.5 }}>
          You studied
        </div>
        <div
          style={{
            marginTop: 8,
            color: "#F8FAFC",
            fontFamily: SERIF,
            fontSize: 254,
            lineHeight: 0.92,
            fontWeight: 700,
            letterSpacing: -12,
            textShadow: "0 0 70px rgba(34,197,94,0.24)",
            scale: 0.94 + entrance * 0.06,
          }}
        >
          5000
        </div>
        <div style={{ marginTop: 18, color: "#22C55E", fontSize: 78, lineHeight: 1, fontWeight: 900, letterSpacing: -2 }}>
          English words...
        </div>
      </Interactive.Div>

      <Interactive.Div
        name="Glowing memory network"
        style={{
          position: "absolute",
          left: 260,
          top: 830,
          opacity: exit,
          scale: interpolate(frame, [0, 26, 34, 44], [0.88, 1, 1, 1.12], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
          translate: interpolate(frame, [0, 44], ["0px 16px", "0px -16px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <NetworkCore progress={networkProgress} />
      </Interactive.Div>

      {cards.map((card, index) => (
        <WordCard
          key={card.text}
          text={card.text}
          accent={index === 1 || index === 3}
          style={{
            left: card.left,
            top: card.top,
            rotate: `${card.rotate + Math.sin(frame / 12 + index) * 1.6}deg`,
            opacity:
              clamp((frame - card.delay) / 7) *
              interpolate(frame, [34, 44], [1, 0.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            scale: 0.86 + clamp((frame - card.delay) / 8) * 0.14,
            translate: `${card.x * (1 - clamp((frame - card.delay) / 10))}px ${
              card.y * (1 - clamp((frame - card.delay) / 10)) + Math.sin(frame / 10 + index) * 8
            }px`,
          }}
        />
      ))}
    </SceneShell>
  );
};
