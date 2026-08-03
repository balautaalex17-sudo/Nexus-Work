import "./index.css";
import { Composition } from "remotion";
import { HadIKnownVideo } from "./HadIKnownVideo";
import { grammarShortSchema, hadIKnownDefaults } from "./videoData";
import { WhyForgetWordsVideo } from "./why-forget-words/WhyForgetWordsVideo";
import { IAmAgreeVideo } from "./i-am-agree/IAmAgreeVideo";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="HadIKnownNexasProduct"
      component={HadIKnownVideo}
      durationInFrames={270}
      fps={30}
      width={1080}
      height={1920}
      schema={grammarShortSchema}
      defaultProps={hadIKnownDefaults}
    />
    <Composition
      id="WhyYouForgetEnglishWords"
      component={WhyForgetWordsVideo}
      durationInFrames={298}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="WhyIAmAgreeIsWrong"
      component={IAmAgreeVideo}
      durationInFrames={291}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false }}
    />
    <Composition
      id="WhyIAmAgreeIsWrongPlatformReview"
      component={IAmAgreeVideo}
      durationInFrames={291}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: true }}
    />
  </>
);
