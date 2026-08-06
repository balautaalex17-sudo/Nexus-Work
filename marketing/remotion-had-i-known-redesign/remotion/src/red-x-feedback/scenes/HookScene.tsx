import { Interactive, useCurrentFrame, interpolate, Easing } from "remotion";
import { SERIF } from "../../fonts";
import { colors } from "../../theme";
import type { RedXFeedbackProps } from "../content";
import { ProductViewport } from "../components/ProductViewport";
import {
  BrandLine,
  FocusBracket,
  SceneCanvas,
} from "../components/EditorialSystem";

export const HookScene: React.FC<RedXFeedbackProps> = () => {
  const frame = useCurrentFrame();
  return (
    <SceneCanvas>
      <BrandLine />
      <Interactive.Div
        name="Confrontational hook"
        style={{
          position: "absolute",
          left: 78,
          right: 78,
          top: 174,
          fontFamily: SERIF,
          fontSize: 84,
          fontWeight: 700,
          lineHeight: 0.94,
          letterSpacing: -3.2,
          color: colors.ink,
          opacity: interpolate(frame, [0, 7], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          translate: interpolate(frame, [0, 9], ["0px 18px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          zIndex: 30,
        }}
      >
        A <span style={{ color: colors.red }}>RED X</span>
        <br />
        TEACHES YOU NOTHING.
      </Interactive.Div>
      <ProductViewport
        name="Real Nexas wrong-answer result"
        src="ui/red-x-feedback/review-mistake.png"
        sourceWidth={3200}
        sourceHeight={2400}
        viewport={{ left: 52, top: 430, width: 976, height: 900 }}
        startCamera={{ focusX: 1080, focusY: 1635, scale: 0.56 }}
        endCamera={{ focusX: 1120, focusY: 1738, scale: 0.66 }}
        durationInFrames={36}
        borderColor="rgba(168, 84, 72, 0.34)"
      />
      <FocusBracket
        name="Initial real red error focus"
        left={220}
        top={1140}
        width={560}
        height={118}
        color={colors.red}
        delay={7}
      />
    </SceneCanvas>
  );
};
