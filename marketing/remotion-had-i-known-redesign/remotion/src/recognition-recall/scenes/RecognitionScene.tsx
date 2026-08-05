import { interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { colors } from "../../theme";
import type { RecognitionRecallProps } from "../content";
import {
  MemoryArchive,
  PaperCanvas,
  StageLabel,
  VocabularyCard,
  editorialEase,
  sceneProgress,
} from "../components/EditorialSystem";

export const RecognitionScene: React.FC<RecognitionRecallProps> = ({ word }) => {
  const frame = useCurrentFrame();
  const questionIn = sceneProgress(frame, 0, 8);
  const cardIn = sceneProgress(frame, 5, 14);
  const yesIn = sceneProgress(frame, 18, 27);

  return (
    <PaperCanvas name="Recognition: answer remains visible">
      <StageLabel opacity={questionIn}>Recognition</StageLabel>
      <div
        style={{
          position: "absolute",
          left: 145,
          right: 145,
          top: 328,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 61,
          lineHeight: 1.04,
          fontWeight: 700,
          letterSpacing: -2.3,
          textAlign: "center",
          opacity: questionIn,
          translate: `0px ${interpolate(questionIn, [0, 1], [16, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          })}px`,
        }}
      >
        Have you seen this word before?
      </div>

      <MemoryArchive top={1175} drawerOpen={cardIn} />
      <VocabularyCard
        word={word}
        width={560}
        height={132}
        name="Visible recognition card"
        style={{
          left: 260,
          top: interpolate(cardIn, [0, 1], [1240, 648], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          opacity: cardIn,
          zIndex: 20,
        }}
      />

      <div
        style={{
          position: "absolute",
          left: 390,
          top: 885,
          width: 300,
          height: 112,
          border: `2px solid ${colors.green}`,
          backgroundColor: colors.greenSoft,
          color: colors.greenHover,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 54,
          fontWeight: 800,
          letterSpacing: 4,
          opacity: yesIn,
          scale: interpolate(yesIn, [0, 1], [0.96, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
            output: "perceptual-scale",
          }),
        }}
      >
        YES
      </div>
      <div
        style={{
          position: "absolute",
          left: 180,
          right: 180,
          top: 1040,
          color: colors.inkSoft,
          fontSize: 29,
          lineHeight: 1.2,
          fontWeight: 700,
          textAlign: "center",
          opacity: yesIn,
        }}
      >
        A useful first step. The answer is still visible.
      </div>
    </PaperCanvas>
  );
};
