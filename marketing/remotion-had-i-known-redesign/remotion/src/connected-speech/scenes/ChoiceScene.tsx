import { Interactive, useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { TranscriptStrip } from "../components/TranscriptStrip";

type ChoiceSceneProps = {
  readonly optionALead: string;
  readonly optionAFocus: string;
  readonly optionATail: string;
  readonly optionBLead: string;
  readonly optionBFocus: string;
  readonly optionBTail: string;
};

export const ChoiceScene: React.FC<ChoiceSceneProps> = (props) => {
  const frame = useCurrentFrame();
  const optionA = editorialProgress(frame, 0, 8);
  const optionB = editorialProgress(frame, 7, 15);
  const prompt = editorialProgress(frame, 18, 27);
  const exit = editorialProgress(frame, 51, 57);

  return (
    <Interactive.Div
      name="Two transcript interpretations"
      style={{ position: "absolute", inset: 0, opacity: 1 - exit }}
    >
      <TranscriptStrip
        label="A"
        lead={props.optionALead}
        focus={props.optionAFocus}
        tail={props.optionATail}
        top={620}
        progress={optionA}
      />
      <TranscriptStrip
        label="B"
        lead={props.optionBLead}
        focus={props.optionBFocus}
        tail={props.optionBTail}
        top={790}
        progress={optionB}
      />

      <Interactive.Div
        name="A or B viewer prompt"
        style={{
          position: "absolute",
          left: 220,
          top: 1045,
          width: 640,
          color: colors.ink,
          fontFamily: SANS,
          fontSize: 30,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 4.8,
          textAlign: "center",
          opacity: prompt,
          translate: `0px ${(1 - prompt) * 10}px`,
        }}
      >
        A OR B?
      </Interactive.Div>
    </Interactive.Div>
  );
};
