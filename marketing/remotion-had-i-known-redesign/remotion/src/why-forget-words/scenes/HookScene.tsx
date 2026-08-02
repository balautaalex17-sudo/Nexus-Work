import { Interactive, interpolate, useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { MemoryNetworkPanel, SceneShell, ease, progress } from "../shared";

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const headlineIn = progress(frame, 0, 8);

  return (
    <SceneShell name="Hook scene">
      <Interactive.Div
        name="Hook headline"
        style={{
          position: "absolute",
          left: 78,
          right: 78,
          top: 220,
          opacity: 0.9 + headlineIn * 0.1,
          transform: `translateY(${interpolate(headlineIn, [0, 1], [14, 0], {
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
          You learned
        </div>
        <div
          style={{
            marginTop: 14,
            maxWidth: 900,
            color: colors.ink,
            fontSize: 104,
            lineHeight: 0.96,
            fontWeight: 700,
            letterSpacing: -5.2,
          }}
        >
          <span style={{ color: colors.green }}>thousands</span> of words.
        </div>
      </Interactive.Div>

      <MemoryNetworkPanel frame={frame} state="build" />
    </SceneShell>
  );
};
