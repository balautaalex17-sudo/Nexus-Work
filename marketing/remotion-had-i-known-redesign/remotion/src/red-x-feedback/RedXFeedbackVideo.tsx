import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { staticFile } from "remotion";
import type { RedXFeedbackProps } from "./content";
import { SafeAreaOverlay } from "./components/EditorialSystem";
import { HookScene } from "./scenes/HookScene";
import { MistakeScene } from "./scenes/MistakeScene";
import { ExplanationScene } from "./scenes/ExplanationScene";
import { PatternScene } from "./scenes/PatternScene";
import { RecommendationScene } from "./scenes/RecommendationScene";
import { NextExerciseScene } from "./scenes/NextExerciseScene";
import { TakeawayScene } from "./scenes/TakeawayScene";

export const RedXFeedbackVideo: React.FC<RedXFeedbackProps> = (props) => (
  <>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={36}>
        <HookScene {...props} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 4 })}
      />
      <TransitionSeries.Sequence durationInFrames={40}>
        <MistakeScene {...props} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 4 })}
      />
      <TransitionSeries.Sequence durationInFrames={58}>
        <ExplanationScene {...props} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 4 })}
      />
      <TransitionSeries.Sequence durationInFrames={52}>
        <PatternScene {...props} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 4 })}
      />
      <TransitionSeries.Sequence durationInFrames={52}>
        <RecommendationScene {...props} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 4 })}
      />
      <TransitionSeries.Sequence durationInFrames={49}>
        <NextExerciseScene {...props} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 4 })}
      />
      <TransitionSeries.Sequence durationInFrames={43}>
        <TakeawayScene {...props} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <Audio
      name="Restrained product-focused sound design"
      src={staticFile("audio/red-x-feedback-sound-design.wav")}
      volume={0.46}
    />
    <SafeAreaOverlay show={props.showSafeArea} />
  </>
);
