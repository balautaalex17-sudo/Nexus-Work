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
  editorialEase,
  sceneProgress,
} from "../components/EditorialSystem";

const vagueWords = [
  { text: "unclear", left: 150, top: 935, delay: 12 },
  { text: "uncertain", left: 560, top: 1018, delay: 17 },
  { text: "ambiguous", left: 222, top: 1110, delay: 22 },
] as const;

export const RecallFailureScene: React.FC<RecognitionRecallProps> = ({
  primarySentenceLead,
}) => {
  const frame = useCurrentFrame();
  const sentenceIn = sceneProgress(frame, 0, 7);
  const failedPath = sceneProgress(frame, 7, 29) * 0.53;
  const questionIn = sceneProgress(frame, 8, 14);

  return (
    <PaperCanvas name="Recall: incomplete memory path">
      <StageLabel color={colors.red} opacity={sentenceIn}>
        Recall
      </StageLabel>

      <div
        style={{
          position: "absolute",
          left: 130,
          right: 130,
          top: 326,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 53,
          lineHeight: 1.1,
          fontWeight: 700,
          letterSpacing: -1.9,
          textAlign: "center",
          opacity: sentenceIn,
        }}
      >
        {primarySentenceLead}
      </div>
      <div
        style={{
          position: "absolute",
          left: 290,
          top: 465,
          width: 500,
          height: 94,
          borderBottom: `4px solid ${colors.red}`,
          color: colors.red,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 46,
          fontWeight: 700,
          letterSpacing: 7,
          opacity: sentenceIn,
        }}
      >
        ________
      </div>
      <div
        style={{
          position: "absolute",
          left: 200,
          right: 200,
          top: 618,
          color: colors.inkSoft,
          fontSize: 31,
          fontWeight: 700,
          textAlign: "center",
          opacity: questionIn,
          translate: `0px ${interpolate(questionIn, [0, 1], [12, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          })}px`,
        }}
      >
        What was the word?
      </div>

      <MemoryPathway
        path="M540 1334 C545 1220 437 1168 475 1060 C510 965 585 920 540 795 C520 737 535 700 540 674"
        progress={failedPath}
        color={colors.red}
        baseColor={colors.line}
        baseOpacity={0.14}
        strokeWidth={7}
        name="Failed recall pathway"
      />
      {vagueWords.map(({ text, left, top, delay }, index) => {
        const wordIn = sceneProgress(frame, delay, delay + 7);
        const drift = sceneProgress(frame, delay + 7, delay + 19);
        return (
          <CueCard
            key={text}
            left={left}
            top={top}
            width={index === 1 ? 270 : 260}
            muted
            opacity={wordIn * (1 - sceneProgress(frame, 32, 41))}
            style={{
              translate: `${interpolate(drift, [0, 1], [0, index % 2 === 0 ? -14 : 14], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: editorialEase,
              })}px 0px`,
            }}
          >
            {text}
          </CueCard>
        );
      })}

      <MemoryArchive top={1325} accent={colors.red} label="WORD STORED, ACCESS BLOCKED" />
    </PaperCanvas>
  );
};
