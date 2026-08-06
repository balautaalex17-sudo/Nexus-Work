import { Interactive } from "remotion";
import { SERIF } from "../fonts";
import { colors } from "../theme";
import type { RedXFeedbackProps } from "./content";
import { ProductViewport } from "./components/ProductViewport";
import {
  BrandLine,
  FocusBracket,
  SceneCanvas,
} from "./components/EditorialSystem";

export const RedXFeedbackThumbnail: React.FC<RedXFeedbackProps> = () => (
  <SceneCanvas>
    <BrandLine />
    <Interactive.Div
      name="Thumbnail headline"
      style={{
        position: "absolute",
        left: 78,
        right: 78,
        top: 250,
        fontFamily: SERIF,
        fontSize: 94,
        fontWeight: 700,
        lineHeight: 0.92,
        letterSpacing: -3.5,
        color: colors.ink,
        zIndex: 30,
      }}
    >
      A <span style={{ color: colors.red }}>RED X</span>
      <br />
      IS NOT FEEDBACK.
    </Interactive.Div>
    <ProductViewport
      name="Thumbnail real Nexas error crop"
      src="ui/red-x-feedback/review-mistake.png"
      sourceWidth={3200}
      sourceHeight={2400}
      viewport={{ left: 80, top: 650, width: 640, height: 720 }}
      startCamera={{ focusX: 900, focusY: 1950, scale: 0.9 }}
      endCamera={{ focusX: 900, focusY: 1950, scale: 0.9 }}
      durationInFrames={1}
      borderColor="rgba(168, 84, 72, 0.46)"
    />
    <FocusBracket
      name="Thumbnail wrong answer focus"
      left={350}
      top={962}
      width={330}
      height={106}
      color={colors.red}
    />
  </SceneCanvas>
);
