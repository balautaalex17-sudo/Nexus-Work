import { useCurrentFrame } from "remotion";
import type { NeedntHaveProps } from "../content";
import { needntHaveDurations } from "../content";
import {
  DinnerAlreadySet,
  EditorialHeadline,
  GrammarCanvas,
  Kicker,
  sceneOpacity,
  sceneProgress,
} from "../components/GrammarSystem";

export const SetupScene: React.FC<NeedntHaveProps> = ({ contextLine }) => {
  const frame = useCurrentFrame();
  const duration = needntHaveDurations.setup;
  const opacity = sceneOpacity(frame, duration);
  const draw = sceneProgress(frame, 4, 29);

  return (
    <GrammarCanvas
      name="Setup: dinner is already covered"
      section="THE CONTEXT"
    >
      <Kicker top={250} opacity={opacity}>
        BEFORE THE SHOPPING
      </Kicker>
      <EditorialHeadline
        name="Dinner context"
        top={318}
        fontSize={76}
        opacity={opacity}
      >
        {contextLine}
      </EditorialHeadline>
      <DinnerAlreadySet
        progress={draw}
        opacity={opacity}
        style={{
          left: 220,
          top: 650,
          scale: 0.89,
          transformOrigin: "top left",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 220,
          top: 1370,
          width: 640,
          color: "#676256",
          fontFamily: "Nunito Nexas",
          fontSize: 38,
          lineHeight: 1.2,
          fontWeight: 700,
          textAlign: "center",
          opacity: opacity * sceneProgress(frame, 21, 32),
        }}
      >
        Buying more food was unnecessary.
      </div>
    </GrammarCanvas>
  );
};
