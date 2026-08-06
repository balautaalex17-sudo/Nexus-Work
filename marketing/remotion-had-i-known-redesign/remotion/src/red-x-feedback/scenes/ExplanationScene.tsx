import { Interactive, Easing, interpolate, useCurrentFrame } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import type { RedXFeedbackProps } from "../content";
import { ProductViewport } from "../components/ProductViewport";
import {
  AnnotationTag,
  BrandLine,
  FocusBracket,
  SceneCanvas,
} from "../components/EditorialSystem";

export const ExplanationScene: React.FC<RedXFeedbackProps> = ({
  wrongAnswer,
  correctAnswer,
}) => {
  const frame = useCurrentFrame();
  return (
    <SceneCanvas>
      <BrandLine />
      <AnnotationTag
        name="Why was it wrong annotation"
        label="WHY WAS IT WRONG?"
        left={78}
        top={188}
        tone="sage"
        delay={2}
      />
      <ProductViewport
        name="Real Nexas explanation panel"
        src="ui/red-x-feedback/review-explanation.png"
        sourceWidth={3200}
        sourceHeight={2400}
        viewport={{ left: 52, top: 300, width: 976, height: 820 }}
        startCamera={{ focusX: 880, focusY: 1767, scale: 0.76 }}
        endCamera={{ focusX: 950, focusY: 1904, scale: 0.84 }}
        durationInFrames={58}
        borderColor="rgba(93, 112, 82, 0.46)"
      />
      <FocusBracket
        name="Real explanation text focus"
        left={68}
        top={748}
        width={900}
        height={178}
        color={colors.green}
        delay={13}
      />
      <Interactive.Div
        name="Answer relationship annotation"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 1235,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 18,
          fontFamily: SANS,
          fontSize: 30,
          fontWeight: 800,
          color: colors.ink,
          opacity: interpolate(frame, [24, 34], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <span style={{ color: colors.red }}>{wrongAnswer}</span>
        <span style={{ color: colors.inkSoft }}>→ why not?</span>
        <span style={{ color: colors.green }}>{correctAnswer}</span>
      </Interactive.Div>
    </SceneCanvas>
  );
};
