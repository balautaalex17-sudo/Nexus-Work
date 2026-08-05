import { Interactive, useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { SpokenWrittenTransform } from "../components/SpokenWrittenTransform";

type RevealSceneProps = {
  readonly writtenSentence: string;
  readonly spokenSentence: string;
  readonly grammarFirst: string;
  readonly grammarSecond: string;
  readonly contraction: string;
  readonly followingWord: string;
};

export const RevealScene: React.FC<RevealSceneProps> = (props) => {
  const frame = useCurrentFrame();
  const incorrect = editorialProgress(frame, 0, 4) * 0.62;
  const correct = editorialProgress(frame, 3, 10);
  const exit = editorialProgress(frame, 35, 39);

  return (
    <Interactive.Div
      name="Correct transcript reveal"
      style={{ position: "absolute", inset: 0, opacity: 1 - exit }}
    >
      <Interactive.Div
        name="Incorrect A interpretation"
        style={{
          position: "absolute",
          left: 380,
          top: 474,
          width: 92,
          color: colors.red,
          fontFamily: SANS,
          fontSize: 34,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 2,
          textAlign: "center",
          opacity: incorrect,
        }}
      >
        A ×
      </Interactive.Div>
      <Interactive.Div
        name="Correct B interpretation"
        style={{
          position: "absolute",
          left: 490,
          top: 460,
          width: 160,
          color: colors.greenHover,
          fontFamily: SANS,
          fontSize: 47,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 1.6,
          textAlign: "center",
          opacity: correct,
          translate: `0px ${(1 - correct) * 9}px`,
        }}
      >
        B ✓
      </Interactive.Div>

      <SpokenWrittenTransform
        frame={frame}
        top={650}
        writtenSentence={props.writtenSentence}
        spokenSentence={props.spokenSentence}
        grammarFirst={props.grammarFirst}
        grammarSecond={props.grammarSecond}
        contraction={props.contraction}
        followingWord={props.followingWord}
      />
    </Interactive.Div>
  );
};
