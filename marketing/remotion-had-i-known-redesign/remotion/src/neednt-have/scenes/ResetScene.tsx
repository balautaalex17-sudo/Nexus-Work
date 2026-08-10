import { useCurrentFrame } from "remotion";
import { needntHaveDurations } from "../content";
import {
  GrammarCanvas,
  NecessityActionBoard,
  sceneOpacity,
  sceneProgress,
} from "../components/GrammarSystem";

export const ResetScene: React.FC = () => {
  const frame = useCurrentFrame();
  const duration = needntHaveDurations.reset;
  const swap = sceneProgress(frame, 4, 24);
  const opacity = sceneOpacity(frame, duration, true);

  return (
    <GrammarCanvas
      name="Reset: action certainty is removed"
      section="RESET THE ACTION"
    >
      <NecessityActionBoard
        actionState={swap < 0.5 ? "happened" : "unspecified"}
        progress={1}
        actionTransition={0.48 + Math.abs(swap - 0.5) * 1.04}
        opacity={opacity}
        top={530}
        name="Same necessity with action state reset"
      />
    </GrammarCanvas>
  );
};
