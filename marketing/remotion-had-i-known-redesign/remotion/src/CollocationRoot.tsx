import { Composition } from "remotion";
import { MakeAMistakeVideo } from "./make-a-mistake/MakeAMistakeVideo";

export const CollocationRoot: React.FC = () => (
  <>
    <Composition
      id="MakeAMistakeCollocation"
      component={MakeAMistakeVideo}
      durationInFrames={405}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false }}
    />
    <Composition
      id="MakeAMistakeCollocationPlatformReview"
      component={MakeAMistakeVideo}
      durationInFrames={405}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: true }}
    />
  </>
);
