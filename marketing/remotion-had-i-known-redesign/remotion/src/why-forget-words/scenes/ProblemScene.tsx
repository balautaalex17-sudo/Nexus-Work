import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { NetworkCore, SceneShell, WordCard } from "../shared";

export const ProblemScene: React.FC = () => {
  const frame = useCurrentFrame();
  const lostCards = [
    { text: "glimpse", left: 92, top: 785, dx: -270, dy: 560, rotate: -28 },
    { text: "achieve", left: 690, top: 820, dx: 230, dy: 480, rotate: 35 },
    { text: "barely", left: 60, top: 1240, dx: -210, dy: 400, rotate: 26 },
    { text: "recover", left: 710, top: 1260, dx: 260, dy: 520, rotate: -32 },
    { text: "despite", left: 372, top: 1440, dx: 20, dy: 420, rotate: 18 },
  ];

  return (
    <SceneShell name="Problem scene" accent="blue">
      <Interactive.Div
        name="Question headline"
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: 230,
          zIndex: 5,
          textAlign: "center",
          opacity: interpolate(frame, [0, 5, 37, 44], [0.78, 1, 1, 0.38], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: [
              Easing.bezier(0.16, 1, 0.3, 1),
              Easing.linear,
              Easing.bezier(0.4, 0, 1, 1),
            ],
          }),
          translate: interpolate(frame, [0, 12, 36, 44], ["0px 20px", "0px 0px", "0px 0px", "0px -34px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <div style={{ color: "#CBD5E1", fontSize: 64, lineHeight: 1, fontWeight: 800, letterSpacing: 1.2 }}>
          ...so why do you
        </div>
        <div
          style={{
            marginTop: 12,
            color: "#F8FAFC",
            fontFamily: SERIF,
            fontSize: 168,
            lineHeight: 0.92,
            fontWeight: 700,
            letterSpacing: -7,
          }}
        >
          forget them?
        </div>
      </Interactive.Div>

      <Interactive.Div
        name="Fading memory network"
        style={{
          position: "absolute",
          left: 260,
          top: 750,
          opacity: interpolate(frame, [0, 34], [0.64, 0.08], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.4, 0, 1, 1),
          }),
          scale: interpolate(frame, [0, 44], [1.05, 0.9], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            output: "perceptual-scale",
          }),
        }}
      >
        <NetworkCore progress={Math.max(0.08, 1 - frame / 40)} dim />
      </Interactive.Div>

      {lostCards.map((card, index) => (
        <WordCard
          key={card.text}
          text={card.text}
          style={{
            left: card.left,
            top: card.top,
            opacity: interpolate(frame, [0, 10 + index * 2, 36 + index], [0.82, 0.72, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.4, 0, 1, 1),
            }),
            translate: interpolate(frame, [0, 44], ["0px 0px", `${card.dx}px ${card.dy}px`], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.4, 0, 0.7, 1),
            }),
            rotate: interpolate(frame, [0, 44], ["0deg", `${card.rotate}deg`], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />
      ))}

      {Array.from({ length: 14 }).map((_, index) => (
        <div
          key={index}
          style={{
            position: "absolute",
            left: 226 + ((index * 131) % 620),
            top: 1040 + ((index * 79) % 420),
            width: 5 + (index % 3) * 3,
            height: 5 + (index % 3) * 3,
            borderRadius: 999,
            backgroundColor: index % 4 === 0 ? "#60A5FA" : "#64748B",
            opacity: interpolate(frame, [4 + index, 22 + index, 44], [0, 0.72, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [0, 44], ["0px 0px", `${(index % 2 ? 1 : -1) * (40 + index * 5)}px ${120 + index * 11}px`], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />
      ))}
    </SceneShell>
  );
};
