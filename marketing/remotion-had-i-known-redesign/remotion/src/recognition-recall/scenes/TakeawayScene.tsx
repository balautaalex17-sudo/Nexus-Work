import { interpolate, useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import {
  BrandLockup,
  MemoryArchive,
  PaperCanvas,
  SerifHeadline,
  VocabularyCard,
  editorialEase,
  sceneProgress,
} from "../components/EditorialSystem";

export const TakeawayScene: React.FC<{ word: string }> = ({ word }) => {
  const frame = useCurrentFrame();
  const titleIn = sceneProgress(frame, 0, 10);
  const stepsIn = sceneProgress(frame, 8, 20);
  const brandIn = sceneProgress(frame, 18, 34);
  const settle = sceneProgress(frame, 36, 74);

  return (
    <PaperCanvas name="Final takeaway: recognition is not recall">
      <SerifHeadline
        name="Final recognition takeaway"
        top={430}
        fontSize={88}
        opacity={titleIn}
        style={{
          translate: `0px ${interpolate(titleIn, [0, 1], [18, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          })}px`,
        }}
      >
        Recognition is
        <br />
        <span style={{ color: colors.green }}>not recall.</span>
      </SerifHeadline>

      <div
        style={{
          position: "absolute",
          left: 130,
          right: 130,
          top: 730,
          color: colors.inkSoft,
          fontSize: 42,
          lineHeight: 1.15,
          fontWeight: 700,
          letterSpacing: 0.3,
          textAlign: "center",
          opacity: stepsIn,
        }}
      >
        Use it. Retrieve it. Revisit it.
      </div>

      <BrandLockup
        centered
        style={{ top: 980, opacity: brandIn, scale: 0.92 + brandIn * 0.08 }}
      />

      <VocabularyCard
        word={word}
        compact
        success
        width={330}
        height={94}
        name="Stored accessible equivocal card"
        style={{
          left: 375,
          top: interpolate(settle, [0, 1], [1265, 1418], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: editorialEase,
          }),
          opacity: settle,
          zIndex: 7,
        }}
      />
      <MemoryArchive
        top={1380}
        drawerOpen={
          sceneProgress(frame, 26, 38) * (1 - sceneProgress(frame, 68, 80))
        }
        opacity={sceneProgress(frame, 22, 36)}
        label="ACCESS BUILT THROUGH RETRIEVAL"
      />
    </PaperCanvas>
  );
};
