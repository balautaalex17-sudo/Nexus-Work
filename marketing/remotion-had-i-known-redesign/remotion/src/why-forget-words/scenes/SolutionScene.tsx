import { Interactive, interpolate, useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { SceneShell, ease, progress } from "../shared";

const phraseCards = [
  { text: "abandon a plan", left: 70, top: 660, width: 400, delay: 6 },
  { text: "abandoned building", left: 610, top: 660, width: 400, delay: 20 },
  { text: "abandon hope", left: 340, top: 1300, width: 400, delay: 34 },
] as const;

const paths = [
  "M540 895 C390 850 300 795 270 720",
  "M540 895 C690 850 780 795 810 720",
  "M540 895 C540 1075 540 1200 540 1360",
] as const;

export const SolutionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const headlineIn = progress(frame, 0, 9);
  const exit = progress(frame, 62, 71);

  return (
    <SceneShell name="Context example scene">
      <Interactive.Div
        name="Context headline"
        style={{
          position: "absolute",
          left: 78,
          right: 78,
          top: 210,
          opacity: headlineIn * (1 - exit * 0.75),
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
            fontSize: 82,
            lineHeight: 0.98,
            fontWeight: 700,
            letterSpacing: -4,
          }}
        >
          Not isolated words.
        </div>
        <div
          style={{
            marginTop: 9,
            color: colors.green,
            fontSize: 118,
            lineHeight: 0.94,
            fontWeight: 700,
            letterSpacing: -6,
          }}
        >
          Context.
        </div>
      </Interactive.Div>

      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", left: 0, top: 0, opacity: 1 - exit * 0.65 }}
      >
        {paths.map((path, index) => {
          const lineIn = progress(frame, phraseCards[index].delay, phraseCards[index].delay + 16);
          return (
            <path
              key={path}
              d={path}
              fill="none"
              stroke={colors.green}
              strokeWidth="5"
              strokeLinecap="round"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={1 - lineIn}
              opacity={0.82}
            />
          );
        })}
      </svg>

      {phraseCards.map((card, index) => {
        const cardIn = progress(frame, card.delay + 6, card.delay + 19);
        const centerLeft = 540 - card.width / 2;
        const centerTop = 832 + (126 - 108) / 2;
        const currentLeft = interpolate(cardIn, [0, 1], [centerLeft, card.left], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: ease,
        });
        const currentTop = interpolate(cardIn, [0, 1], [centerTop, card.top], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: ease,
        });

        return (
          <Interactive.Div
            key={card.text}
            name={`${card.text} phrase card`}
            style={{
              position: "absolute",
              left: currentLeft,
              top: currentTop,
              width: card.width,
              height: 108,
              borderRadius: 26,
              border: `2px solid ${colors.green}`,
              backgroundColor: colors.surface,
              color: colors.ink,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 18px 38px rgba(93, 112, 82, 0.13)",
              fontSize: index === 1 ? 39 : 42,
              lineHeight: 1,
              fontWeight: 700,
              letterSpacing: -0.8,
              opacity: cardIn * (1 - exit * 0.7),
              transform: `scale(${0.9 + cardIn * 0.1})`,
            }}
          >
            {card.text}
          </Interactive.Div>
        );
      })}

      <Interactive.Div
        name="Central abandon word"
        style={{
          position: "absolute",
          left: 350,
          top: 832,
          width: 380,
          height: 126,
          borderRadius: 30,
          backgroundColor: colors.green,
          color: colors.white,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 20px 44px rgba(93, 112, 82, 0.24)",
          fontSize: 52,
          lineHeight: 1,
          fontWeight: 700,
          opacity: 1 - exit * 0.72,
          transform: `scale(${1 - exit * 0.04})`,
          zIndex: 10,
        }}
      >
        abandon
      </Interactive.Div>
    </SceneShell>
  );
};
