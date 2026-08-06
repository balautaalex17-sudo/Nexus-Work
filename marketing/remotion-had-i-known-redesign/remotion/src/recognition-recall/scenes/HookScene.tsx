import { interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { colors } from "../../theme";
import type { RecognitionRecallProps } from "../content";
import {
  MemoryArchive,
  PaperCanvas,
  VocabularyCard,
  editorialEase,
  sceneProgress,
} from "../components/EditorialSystem";

export const HookScene: React.FC<RecognitionRecallProps> = ({ word }) => {
  const frame = useCurrentFrame();
  const arrival = sceneProgress(frame, 0, 7);
  const archiveTravel = sceneProgress(frame, 68, 100);

  return (
    <PaperCanvas name="Hook: learned but inaccessible">
      <div
        style={{
          position: "absolute",
          left: 112,
          right: 112,
          top: 262,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 91,
          lineHeight: 0.98,
          fontWeight: 700,
          letterSpacing: -4.2,
        }}
      >
        YOU LEARNED THE
        <br />
        WORD.
        <br />
        <span style={{ color: colors.green }}>SO WHY IS IT GONE?</span>
      </div>

      <VocabularyCard
        word={word}
        compact
        width={320}
        height={88}
        name="Equivocal hook card"
        style={{
          left: interpolate(archiveTravel, [0, 1], [468, 380], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          top: interpolate(archiveTravel, [0, 1], [350, 1296], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          opacity: arrival,
          translate: `${interpolate(arrival, [0, 1], [130, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          })}px 0px`,
          rotate: `${interpolate(archiveTravel, [0, 1], [-1.2, 0.5], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}deg`,
          zIndex: 7,
        }}
      />

      <MemoryArchive
        top={1240}
        drawerOpen={
          sceneProgress(frame, 60, 70) * (1 - sceneProgress(frame, 96, 106))
        }
        accent={archiveTravel > 0.7 ? colors.inkSoft : colors.green}
      />
    </PaperCanvas>
  );
};
