import { useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { colors } from "../../theme";
import type { RecognitionRecallProps } from "../content";
import {
  MemoryPathway,
  PaperCanvas,
  StageLabel,
  VocabularyCard,
  sceneProgress,
} from "../components/EditorialSystem";

export const ContextScene: React.FC<RecognitionRecallProps> = ({
  word,
  secondarySentenceLead,
  secondaryCollocation,
}) => {
  const frame = useCurrentFrame();
  const firstIn = sceneProgress(frame, 0, 7);
  const branchIn = sceneProgress(frame, 7, 21);
  const secondIn = sceneProgress(frame, 14, 25);

  return (
    <PaperCanvas name="A second context strengthens recall">
      <StageLabel top={170} opacity={firstIn}>
        Connect it to context
      </StageLabel>

      <div
        style={{
          position: "absolute",
          left: 220,
          right: 220,
          top: 344,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 43,
          lineHeight: 1.14,
          fontWeight: 700,
          textAlign: "center",
          opacity: firstIn,
        }}
      >
        Her response was deliberately <span style={{ color: colors.green }}>equivocal.</span>
      </div>

      <MemoryPathway
        path="M540 870 C525 720 520 620 540 490"
        progress={firstIn}
        color={colors.green}
        strokeWidth={6}
        name="First contextual memory pathway"
      />
      <MemoryPathway
        path="M540 870 C558 1030 540 1130 540 1260"
        progress={branchIn}
        color={colors.greenHover}
        strokeWidth={7}
        name="Second contextual memory pathway"
      />

      <VocabularyCard
        word={word}
        compact
        success
        width={390}
        height={108}
        name="Central context word card"
        style={{ left: 345, top: 810, opacity: firstIn, zIndex: 20 }}
      />

      <div
        style={{
          position: "absolute",
          left: 220,
          right: 220,
          top: 1266,
          minHeight: 150,
          padding: "34px 38px",
          border: `2px solid ${colors.green}`,
          backgroundColor: colors.surface,
          color: colors.ink,
          fontSize: 38,
          lineHeight: 1.18,
          fontWeight: 700,
          textAlign: "center",
          opacity: secondIn,
        }}
      >
        {secondarySentenceLead}{" "}
        <span
          style={{
            padding: "5px 9px 7px",
            backgroundColor: colors.greenSoft,
            color: colors.greenHover,
            boxDecorationBreak: "clone",
          }}
        >
          {secondaryCollocation}
        </span>
        .
      </div>
      <div
        style={{
          position: "absolute",
          left: 220,
          right: 220,
          top: 1480,
          color: colors.inkSoft,
          fontSize: 29,
          lineHeight: 1.2,
          fontWeight: 700,
          textAlign: "center",
          opacity: secondIn,
        }}
      >
        More natural contexts create more ways back to the word.
      </div>
    </PaperCanvas>
  );
};
