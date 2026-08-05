import "./index.css";
import { Composition, Still } from "remotion";
import { HadIKnownVideo } from "./HadIKnownVideo";
import { grammarShortSchema, hadIKnownDefaults } from "./videoData";
import { WhyForgetWordsVideo } from "./why-forget-words/WhyForgetWordsVideo";
import { IAmAgreeVideo } from "./i-am-agree/IAmAgreeVideo";
import { OnlyThenVideo } from "./only-then/OnlyThenVideo";
import { OnlyThenCover } from "./only-then/OnlyThenCover";
import { MakeAMistakeVideo } from "./make-a-mistake/MakeAMistakeVideo";
import { ThirdConditionalVideo } from "./third-conditional/ThirdConditionalVideo";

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
    <Composition
      id="OnlyThenInversion"
      component={OnlyThenVideo}
      durationInFrames={293}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false }}
    />
    <Still
      id="OnlyThenInversionCover"
      component={OnlyThenCover}
      width={1080}
      height={1920}
    />
    <Composition
      id="OnlyThenInversionPlatformReview"
      component={OnlyThenVideo}
      durationInFrames={293}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: true }}
    />
    <Composition
      id="OnlyThenInversionLayoutReview"
      component={OnlyThenVideo}
      durationInFrames={293}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false, showLayoutGuides: true }}
    />
    <Composition
      id="MakeAMistakeCollocation"
      component={MakeAMistakeVideo}
      durationInFrames={291}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false, showLayoutGuides: false }}
    />
    <Composition
      id="MakeAMistakeCollocationPlatformReview"
      component={MakeAMistakeVideo}
      durationInFrames={291}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: true, showLayoutGuides: false }}
    />
    <Composition
      id="MakeAMistakeCollocationLayoutReview"
      component={MakeAMistakeVideo}
      durationInFrames={291}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false, showLayoutGuides: true }}
    />
    <Composition
      id="NexasThirdConditionalTimeline"
      component={ThirdConditionalVideo}
      durationInFrames={297}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showSafeArea: false }}
    />
    <Composition
      id="NexasThirdConditionalTimelineSafeArea"
      component={ThirdConditionalVideo}
      durationInFrames={297}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showSafeArea: true }}
    />
  </>
);
