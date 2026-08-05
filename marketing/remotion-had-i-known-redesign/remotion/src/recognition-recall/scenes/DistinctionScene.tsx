import { interpolate, useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import type { RecognitionRecallProps } from "../content";
import {
  PaperCanvas,
  SerifHeadline,
  VocabularyCard,
  editorialEase,
  sceneProgress,
} from "../components/EditorialSystem";

export const DistinctionScene: React.FC<RecognitionRecallProps> = ({ word }) => {
  const frame = useCurrentFrame();
  const titleIn = sceneProgress(frame, 0, 7);
  const leftIn = sceneProgress(frame, 4, 11);
  const rightIn = sceneProgress(frame, 8, 16);

  return (
    <PaperCanvas name="Core distinction: recognition is not recall">
      <SerifHeadline
        name="Recognition is not recall equation"
        top={240}
        fontSize={76}
        opacity={titleIn}
      >
        RECOGNITION
        <br />
        <span style={{ color: colors.red }}>≠</span> RECALL
      </SerifHeadline>

      {[
        { left: 220, title: "Recognition", action: "SEE IT", progress: leftIn },
        { left: 560, title: "Recall", action: "PRODUCE IT", progress: rightIn },
      ].map(({ left, title, action, progress }) => (
        <div
          key={title}
          style={{
            position: "absolute",
            left,
            top: 520,
            width: 300,
            height: 710,
            borderLeft: `3px solid ${title === "Recognition" ? colors.green : colors.red}`,
            backgroundColor: title === "Recognition" ? colors.greenSoft : colors.muted,
            opacity: progress,
            translate: `0px ${interpolate(progress, [0, 1], [24, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: editorialEase,
            })}px`,
          }}
        >
          <div
            style={{
              marginTop: 44,
              color: colors.inkSoft,
              fontSize: 27,
              fontWeight: 700,
              letterSpacing: 2.6,
              textAlign: "center",
              textTransform: "uppercase",
            }}
          >
            {title}
          </div>
          <div
            style={{
              marginTop: 15,
              color: title === "Recognition" ? colors.greenHover : colors.red,
              fontSize: 42,
              fontWeight: 800,
              letterSpacing: 2.2,
              textAlign: "center",
            }}
          >
            {action}
          </div>
        </div>
      ))}

      <VocabularyCard
        word={word}
        compact
        width={270}
        height={112}
        name="Recognition visible word card"
        style={{ left: 235, top: 790, opacity: leftIn, zIndex: 10 }}
      />
      <VocabularyCard
        word={word}
        compact
        hidden
        width={270}
        height={112}
        name="Recall hidden word card"
        style={{ left: 575, top: 790, opacity: rightIn, zIndex: 10 }}
      />
      <div
        style={{
          position: "absolute",
          left: 225,
          top: 982,
          width: 290,
          color: colors.inkSoft,
          fontSize: 29,
          lineHeight: 1.18,
          fontWeight: 700,
          textAlign: "center",
          opacity: leftIn,
        }}
      >
        The page supplies the answer.
      </div>
      <div
        style={{
          position: "absolute",
          left: 565,
          top: 982,
          width: 290,
          color: colors.inkSoft,
          fontSize: 29,
          lineHeight: 1.18,
          fontWeight: 700,
          textAlign: "center",
          opacity: rightIn,
        }}
      >
        You must retrieve the answer.
      </div>
    </PaperCanvas>
  );
};
