import { colors } from "../../theme";
import type { RedXFeedbackProps } from "../content";
import { ProductViewport } from "../components/ProductViewport";
import {
  AnnotationTag,
  BrandLine,
  FocusBracket,
  SceneCanvas,
  SceneTitle,
} from "../components/EditorialSystem";

export const NextExerciseScene: React.FC<RedXFeedbackProps> = () => (
  <SceneCanvas>
    <BrandLine />
    <AnnotationTag
      name="New exercise proof label"
      label="REAL NEXT EXERCISE"
      left={78}
      top={183}
      tone="forest"
      delay={2}
    />
    <ProductViewport
      name="Real generated same-pattern exercise"
      src="ui/red-x-feedback/similar-practice-page.png"
      sourceWidth={1600}
      sourceHeight={1200}
      viewport={{ left: 52, top: 330, width: 976, height: 960 }}
      startCamera={{ focusX: 790, focusY: 750, scale: 0.92 }}
      endCamera={{ focusX: 800, focusY: 798, scale: 0.98 }}
      durationInFrames={49}
      borderColor="rgba(72, 96, 64, 0.56)"
    />
    <FocusBracket
      name="Same skill label bracket"
      left={90}
      top={500}
      width={280}
      height={52}
      color={colors.greenHover}
      delay={7}
    />
    <SceneTitle
      name="Same pattern new context proof"
      top={1395}
      size={62}
      align="center"
      color={colors.greenHover}
    >
      SAME PATTERN.
      <br />
      NEW CONTEXT.
    </SceneTitle>
  </SceneCanvas>
);
