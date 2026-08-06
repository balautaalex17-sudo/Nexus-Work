import { colors } from "../../theme";
import type { RedXFeedbackProps } from "../content";
import { ProductViewport } from "../components/ProductViewport";
import {
  AnnotationTag,
  BrandLine,
  FocusBracket,
  SceneCanvas,
} from "../components/EditorialSystem";

export const MistakeScene: React.FC<RedXFeedbackProps> = () => (
  <SceneCanvas>
    <BrandLine />
    <AnnotationTag
      name="Wrong answer annotation"
      label="WRONG ANSWER"
      left={78}
      top={190}
      tone="red"
      delay={2}
    />
    <ProductViewport
      name="Readable real incorrect response"
      src="ui/red-x-feedback/review-mistake.png"
      sourceWidth={3200}
      sourceHeight={2400}
      viewport={{ left: 52, top: 300, width: 976, height: 1000 }}
      startCamera={{ focusX: 1110, focusY: 1756, scale: 0.76 }}
      endCamera={{ focusX: 1115, focusY: 1783, scale: 0.84 }}
      durationInFrames={40}
      borderColor="rgba(168, 84, 72, 0.42)"
    />
    <FocusBracket
      name="Matched answer bracket"
      left={145}
      top={1128}
      width={790}
      height={118}
      color={colors.red}
      delay={7}
    />
  </SceneCanvas>
);
