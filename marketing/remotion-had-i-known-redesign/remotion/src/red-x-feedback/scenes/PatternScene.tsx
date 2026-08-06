import { colors } from "../../theme";
import type { RedXFeedbackProps } from "../content";
import { ProductViewport } from "../components/ProductViewport";
import {
  BrandLine,
  FocusBracket,
  SceneCanvas,
  SceneTitle,
} from "../components/EditorialSystem";

export const PatternScene: React.FC<RedXFeedbackProps> = () => (
  <SceneCanvas>
    <BrandLine />
    <SceneTitle name="Find the pattern headline" top={170} size={80}>
      FIND THE PATTERN.
    </SceneTitle>
    <ProductViewport
      name="Real recurring mistake pattern analysis"
      src="ui/red-x-feedback/pattern-panel.png"
      sourceWidth={2560}
      sourceHeight={1166}
      viewport={{ left: 52, top: 370, width: 976, height: 760 }}
      startCamera={{ focusX: 1870, focusY: 365, scale: 0.66 }}
      endCamera={{ focusX: 1900, focusY: 446, scale: 0.78 }}
      durationInFrames={52}
      borderColor="rgba(93, 112, 82, 0.5)"
    />
    <FocusBracket
      name="Collocations pattern bracket"
      left={68}
      top={750}
      width={944}
      height={302}
      color={colors.green}
      delay={10}
    />
  </SceneCanvas>
);
