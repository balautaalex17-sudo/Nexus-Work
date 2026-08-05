import { interpolate, useCurrentFrame } from "remotion";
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

export const ExposureScene: React.FC<RecognitionRecallProps> = ({
  word,
  definition,
}) => {
  const frame = useCurrentFrame();
  const contentIn = sceneProgress(frame, 0, 7);
  const ambiguityIn = sceneProgress(frame, 7, 17);
  const placement = sceneProgress(frame, 54, 67);

  return (
    <PaperCanvas name="First exposure: visible definition">
      <StageLabel opacity={contentIn}>First exposure</StageLabel>

      <VocabularyCard
        word={word}
        definition={definition}
        width={620}
        height={238}
        name="Equivocal definition card"
        style={{
          left: interpolate(placement, [0, 1], [230, 300], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          top: interpolate(placement, [0, 1], [360, 1256], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          width: interpolate(placement, [0, 1], [620, 480], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          scale: interpolate(placement, [0, 1], [1, 0.84], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
            output: "perceptual-scale",
          }),
          opacity: contentIn,
          zIndex: 7,
        }}
      />

      <div
        style={{
          position: "absolute",
          left: 305,
          top: 738,
          width: 470,
          height: 96,
          border: `2px solid ${colors.inkMid}`,
          backgroundColor: colors.surface,
          color: colors.ink,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 34,
          fontWeight: 800,
          opacity: ambiguityIn * (1 - placement),
        }}
      >
        AN EQUIVOCAL ANSWER
      </div>
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0, opacity: ambiguityIn * (1 - placement) }}
      >
        {["M540 834 C485 884 430 915 370 950", "M540 834 C595 884 650 915 710 950"].map(
          (path) => (
            <path
              key={path}
              d={path}
              fill="none"
              stroke={colors.clay}
              strokeWidth="4"
              strokeLinecap="round"
            />
          ),
        )}
      </svg>
      {[
        { left: 210, label: "INTERPRETATION A" },
        { left: 550, label: "INTERPRETATION B" },
      ].map(({ left, label }) => (
        <div
          key={label}
          style={{
            position: "absolute",
            left,
            top: 934,
            width: 310,
            height: 84,
            border: `1px solid ${colors.line}`,
            backgroundColor: colors.canvas,
            color: colors.inkSoft,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 28,
            letterSpacing: 1.5,
            fontWeight: 700,
            opacity: ambiguityIn * (1 - placement),
          }}
        >
          {label}
        </div>
      ))}

      <MemoryArchive
        top={1260}
        drawerOpen={
          sceneProgress(frame, 49, 56) * (1 - sceneProgress(frame, 64, 70))
        }
      />
    </PaperCanvas>
  );
};
