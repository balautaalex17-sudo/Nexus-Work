import { colors } from "../../theme";
import type { RedXFeedbackProps } from "../content";
import { ProductViewport } from "../components/ProductViewport";
import {
  BrandLine,
  FocusBracket,
  SceneCanvas,
  SceneTitle,
  TapPulse,
} from "../components/EditorialSystem";

export const RecommendationScene: React.FC<RedXFeedbackProps> = () => (
  <SceneCanvas>
    <BrandLine />
    <SceneTitle name="Practise the weakness headline" top={168} size={72}>
      PRACTISE THE WEAKNESS.
    </SceneTitle>
    <ProductViewport
      name="Real Mistakes recommendation"
      src="ui/red-x-feedback/mistakes-part1.png"
      sourceWidth={3200}
      sourceHeight={2400}
      viewport={{ left: 52, top: 400, width: 976, height: 970 }}
      startCamera={{ focusX: 1040, focusY: 1990, scale: 0.68 }}
      endCamera={{ focusX: 1060, focusY: 2050, scale: 0.74 }}
      durationInFrames={52}
      borderColor="rgba(72, 96, 64, 0.52)"
    />
    <FocusBracket
      name="Practice similar action bracket"
      left={290}
      top={700}
      width={422}
      height={118}
      color={colors.greenHover}
      delay={8}
    />
    <TapPulse left={476} top={725} delay={31} />
  </SceneCanvas>
);
