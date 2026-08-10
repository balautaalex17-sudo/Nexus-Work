import { useCurrentFrame } from "remotion";
import { needntHaveDurations } from "../content";
import {
  EditorialHeadline,
  GrammarCanvas,
  Kicker,
  QuestionOption,
  grammarColors,
  sceneOpacity,
  sceneProgress,
} from "../components/GrammarSystem";

export const QuickCheckScene: React.FC = () => {
  const frame = useCurrentFrame();
  const duration = needntHaveDurations.quickCheck;
  const opacity = sceneOpacity(frame, duration, true);
  const answer = sceneProgress(frame, 136, 148);

  return (
    <GrammarCanvas
      name="Quick check: identify the implied action"
      section="QUICK CHECK"
    >
      <Kicker top={230} opacity={opacity}>
        WHICH ONE PROVES FOOD WAS BOUGHT?
      </Kicker>
      <EditorialHeadline
        name="Quick check prompt"
        top={315}
        fontSize={78}
        opacity={opacity}
      >
        A, or B?
      </EditorialHeadline>
      <QuestionOption
        letter="A"
        text="Needn’t have bought"
        selected={answer > 0.5}
        top={650}
        opacity={opacity}
      />
      <QuestionOption
        letter="B"
        text="Didn’t need to buy"
        selected={false}
        top={890}
        opacity={opacity}
      />
      <div
        style={{
          position: "absolute",
          left: 220,
          top: 1255,
          width: 640,
          color: grammarColors.forest,
          fontFamily: "Nunito Nexas",
          fontSize: 38,
          lineHeight: 1.2,
          fontWeight: 800,
          textAlign: "center",
          opacity: opacity * answer,
        }}
      >
        A. The action happened.
      </div>
    </GrammarCanvas>
  );
};
