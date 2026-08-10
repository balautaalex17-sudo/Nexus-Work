import { useCurrentFrame } from "remotion";
import type { NeedntHaveProps } from "../content";
import { needntHaveDurations } from "../content";
import {
  EditorialHeadline,
  GrammarCanvas,
  Kicker,
  NecessityActionBoard,
  grammarColors,
  sceneOpacity,
  sceneProgress,
} from "../components/GrammarSystem";

export const DidntNeedToScene: React.FC<NeedntHaveProps> = ({
  didntNeedSentence,
}) => {
  const frame = useCurrentFrame();
  const duration = needntHaveDurations.didntNeedTo;
  const opacity = sceneOpacity(frame, duration);
  const boardProgress = sceneProgress(frame, 12, 82);

  return (
    <GrammarCanvas
      name="Didn't need to: action not specified"
      section="MEANING 02"
    >
      <Kicker top={216} opacity={opacity} color={grammarColors.warmGrey}>
        DIDN’T NEED TO + VERB
      </Kicker>
      <EditorialHeadline
        name="Didn't need to example"
        top={278}
        fontSize={57}
        opacity={opacity}
      >
        {didntNeedSentence}
      </EditorialHeadline>
      <NecessityActionBoard
        actionState="unspecified"
        progress={boardProgress}
        opacity={opacity}
        top={580}
      />
      <div
        style={{
          position: "absolute",
          left: 220,
          top: 1348,
          width: 640,
          color: grammarColors.greyInk,
          fontFamily: "Nunito Nexas",
          fontSize: 40,
          lineHeight: 1.22,
          fontWeight: 800,
          textAlign: "center",
          opacity: opacity * sceneProgress(frame, 122, 152),
        }}
      >
        No necessity. The action is not specified.
      </div>
    </GrammarCanvas>
  );
};
