import { SERIF } from "../fonts";
import { colors } from "../theme";
import {
  BrandLockup,
  MemoryPathway,
  PaperCanvas,
  VocabularyCard,
} from "./components/EditorialSystem";

export const RecognitionRecallThumbnail: React.FC<{ word: string }> = ({
  word,
}) => (
  <PaperCanvas name="Recognition and recall thumbnail">
    <BrandLockup compact />
    <div
      style={{
        position: "absolute",
        left: 105,
        right: 105,
        top: 310,
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: 88,
        lineHeight: 0.98,
        fontWeight: 700,
        letterSpacing: -4.2,
        textAlign: "center",
      }}
    >
      DO YOU ACTUALLY
      <br />
      <span style={{ color: colors.green }}>KNOW THIS WORD?</span>
    </div>

    <MemoryPathway
      path="M540 950 C450 1045 345 1122 270 1230"
      progress={1}
      color={colors.clay}
      strokeWidth={5}
      opacity={0.48}
      name="Faint first interpretation branch"
    />
    <MemoryPathway
      path="M540 950 C630 1045 735 1122 810 1230"
      progress={1}
      color={colors.clay}
      strokeWidth={5}
      opacity={0.48}
      name="Faint second interpretation branch"
    />
    <VocabularyCard
      word={word}
      width={560}
      height={142}
      name="Thumbnail equivocal card"
      style={{ left: 260, top: 810, zIndex: 20 }}
    />
    {[220, 620].map((left, index) => (
      <div
        key={left}
        style={{
          position: "absolute",
          left,
          top: 1220,
          width: 240,
          height: 122,
          border: `2px solid ${colors.line}`,
          backgroundColor: colors.surface,
          color: colors.clay,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 46,
          fontWeight: 800,
          opacity: 0.58,
          rotate: index === 0 ? "-1.2deg" : "1.2deg",
        }}
      >
        ?
      </div>
    ))}
  </PaperCanvas>
);
