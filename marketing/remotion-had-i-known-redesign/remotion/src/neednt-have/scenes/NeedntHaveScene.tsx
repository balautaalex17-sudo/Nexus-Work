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

export const NeedntHaveScene: React.FC<NeedntHaveProps> = ({
  needntSentence,
}) => {
  const frame = useCurrentFrame();
  const duration = needntHaveDurations.needntHave;
  const opacity = sceneOpacity(frame, duration);
  const boardProgress = sceneProgress(frame, 12, 78);

  return (
    <GrammarCanvas name="Needn't have: action happened" section="MEANING 01">
      <Kicker top={216} opacity={opacity}>
        NEEDN’T HAVE + PAST PARTICIPLE
      </Kicker>
      <EditorialHeadline
        name="Needn't have example"
        top={278}
        fontSize={59}
        opacity={opacity}
      >
        {needntSentence}
      </EditorialHeadline>
      <NecessityActionBoard
        actionState="happened"
        progress={boardProgress}
        opacity={opacity}
        top={580}
      />
      <div
        style={{
          position: "absolute",
          left: 220,
          top: 1362,
          width: 640,
          color: grammarColors.forest,
          fontFamily: "Nunito Nexas",
          fontSize: 41,
          lineHeight: 1.22,
          fontWeight: 800,
          textAlign: "center",
          opacity: opacity * sceneProgress(frame, 100, 130),
        }}
      >
        It happened. It wasn’t necessary.
      </div>
    </GrammarCanvas>
  );
};
