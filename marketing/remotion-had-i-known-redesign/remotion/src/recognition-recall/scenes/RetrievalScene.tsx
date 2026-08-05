import { interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { colors } from "../../theme";
import type { RecognitionRecallProps } from "../content";
import {
  CueCard,
  MemoryArchive,
  MemoryPathway,
  PaperCanvas,
  StageLabel,
  VocabularyCard,
  editorialEase,
  sceneProgress,
} from "../components/EditorialSystem";

const retrievalPath =
  "M540 1452 C382 1348 358 1235 470 1134 C610 1008 690 942 575 829 C500 755 565 682 710 596";

export const RetrievalScene: React.FC<RecognitionRecallProps> = ({
  word,
  primarySentenceLead,
  retrievalCues,
}) => {
  const frame = useCurrentFrame();
  const sentenceIn = sceneProgress(frame, 0, 7);
  const pathIn = sceneProgress(frame, 7, 157);
  const wordIn = sceneProgress(frame, 140, 149);
  const travel = sceneProgress(frame, 146, 171);
  const completed = sceneProgress(frame, 168, 176);

  return (
    <PaperCanvas name="Active retrieval: path completed">
      <StageLabel top={164} opacity={sentenceIn}>
        Active retrieval
      </StageLabel>

      <div
        style={{
          position: "absolute",
          left: 120,
          top: 488,
          width: 430,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 43,
          lineHeight: 1.08,
          fontWeight: 700,
          letterSpacing: -1.2,
          textAlign: "right",
          opacity: sentenceIn,
        }}
      >
        {primarySentenceLead}
      </div>
      <div
        style={{
          position: "absolute",
          left: 560,
          top: 498,
          width: 300,
          height: 80,
          borderBottom: `3px solid ${colors.inkMid}`,
          color: colors.inkSoft,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 36,
          fontWeight: 700,
          letterSpacing: 4,
          opacity: sentenceIn * (1 - completed),
        }}
      >
        ______
      </div>

      <MemoryPathway
        path={retrievalPath}
        progress={pathIn}
        color={colors.green}
        baseColor={colors.line}
        strokeWidth={7}
        name="Completed active retrieval pathway"
      />

      <CueCard
        left={168}
        top={1172}
        width={286}
        active
        opacity={sceneProgress(frame, 39, 48)}
      >
        {retrievalCues[0]}
      </CueCard>
      <CueCard
        left={570}
        top={968}
        width={290}
        active
        opacity={sceneProgress(frame, 70, 80)}
      >
        {retrievalCues[1]}
      </CueCard>
      <CueCard
        left={174}
        top={760}
        width={360}
        active
        opacity={sceneProgress(frame, 128, 139)}
      >
        {retrievalCues[2]}
      </CueCard>

      <MemoryArchive top={1410} drawerOpen={wordIn * (1 - travel)} />
      <VocabularyCard
        word={word}
        compact
        success
        width={340}
        height={94}
        name="Retrieved word card"
        style={{
          left: interpolate(travel, [0, 0.25, 0.5, 0.75, 1], [370, 248, 510, 330, 560], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          top: interpolate(travel, [0, 0.25, 0.5, 0.75, 1], [1368, 1152, 946, 742, 494], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          width: interpolate(travel, [0, 1], [340, 288], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          height: interpolate(travel, [0, 1], [94, 84], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          opacity: wordIn,
          scale: interpolate(wordIn, [0, 1], [0.94, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
            output: "perceptual-scale",
          }),
          zIndex: 30,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 852,
          top: 505,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 44,
          lineHeight: 1,
          fontWeight: 700,
          opacity: completed,
        }}
      >
        .
      </div>
    </PaperCanvas>
  );
};
