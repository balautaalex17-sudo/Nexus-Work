import { Interactive, interpolate, useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { MemoryNetworkPanel, SceneShell, ease, progress } from "../shared";

export const ProblemScene: React.FC = () => {
  const frame = useCurrentFrame();
  const questionIn = progress(frame, 0, 8);

  return (
    <SceneShell name="Tension scene">
      <Interactive.Div
        name="Forget question"
        style={{
          position: "absolute",
          left: 78,
          right: 78,
          top: 220,
          opacity: 0.9 + questionIn * 0.1,
          transform: `translateY(${interpolate(questionIn, [0, 1], [14, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: ease,
          })}px)`,
        }}
      >
        <div
          style={{
            color: colors.inkSoft,
            fontSize: 58,
            lineHeight: 1,
            fontWeight: 700,
            letterSpacing: -1.8,
          }}
        >
          And you still
        </div>
        <div
          style={{
            marginTop: 14,
            color: colors.ink,
            fontSize: 108,
            lineHeight: 0.96,
            fontWeight: 700,
            letterSpacing: -5.4,
          }}
        >
          forget them<span style={{ color: colors.red }}>?</span>
        </div>
      </Interactive.Div>

      <MemoryNetworkPanel frame={frame} state="disconnect" />
    </SceneShell>
  );
};
