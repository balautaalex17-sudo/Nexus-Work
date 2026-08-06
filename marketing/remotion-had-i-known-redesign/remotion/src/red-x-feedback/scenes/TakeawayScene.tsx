import { colors } from "../../theme";
import type { RedXFeedbackProps } from "../content";
import {
  FinalLogo,
  SceneCanvas,
  SceneTitle,
  WorkflowRail,
} from "../components/EditorialSystem";

export const TakeawayScene: React.FC<RedXFeedbackProps> = () => (
  <SceneCanvas>
    <SceneTitle
      name="Final learning takeaway"
      top={430}
      size={86}
      align="center"
      color={colors.ink}
    >
      Learn from the pattern,
      <br />
      not only the answer.
    </SceneTitle>
    <WorkflowRail />
    <FinalLogo />
  </SceneCanvas>
);
