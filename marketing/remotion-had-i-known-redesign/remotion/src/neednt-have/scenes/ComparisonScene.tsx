import { useCurrentFrame } from "remotion";
import type { NeedntHaveProps } from "../content";
import { needntHaveDurations } from "../content";
import {
  GrammarCanvas,
  Kicker,
  MeaningCard,
  sceneOpacity,
  sceneProgress,
} from "../components/GrammarSystem";

export const ComparisonScene: React.FC<NeedntHaveProps> = ({
  needntSentence,
  didntNeedSentence,
}) => {
  const frame = useCurrentFrame();
  const duration = needntHaveDurations.comparison;
  const opacity = sceneOpacity(frame, duration);

  return (
    <GrammarCanvas
      name="Direct grammar meaning comparison"
      section="SIDE BY SIDE"
    >
      <Kicker top={210} opacity={opacity}>
        SAME LACK OF NECESSITY
      </Kicker>
      <MeaningCard
        phrase={needntSentence}
        action="HAPPENED"
        explanation="Food was bought. Buying it was unnecessary."
        tone="happened"
        top={310}
        opacity={opacity}
        progress={sceneProgress(frame, 4, 32)}
      />
      <MeaningCard
        phrase={didntNeedSentence}
        action="NOT SPECIFIED"
        explanation="There was no need. What happened remains unknown."
        tone="unspecified"
        top={820}
        opacity={opacity}
        progress={sceneProgress(frame, 45, 75)}
      />
      <div
        style={{
          position: "absolute",
          left: 220,
          top: 1380,
          width: 640,
          color: "#2C2C24",
          fontFamily: "Fraunces Nexas",
          fontSize: 48,
          lineHeight: 1.08,
          fontWeight: 700,
          letterSpacing: -1.4,
          textAlign: "center",
          opacity: opacity * sceneProgress(frame, 112, 140),
        }}
      >
        The difference is the action.
      </div>
    </GrammarCanvas>
  );
};
