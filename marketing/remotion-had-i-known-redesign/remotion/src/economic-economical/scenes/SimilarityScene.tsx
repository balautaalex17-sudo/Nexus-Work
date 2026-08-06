import { useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { SERIF, SANS } from "../../fonts";
import type { ConfusingWordContrastProps } from "../content";
import {
  ComparisonCanvas,
  ConfusingWordCard,
  VerticalDivider,
  comparisonColors,
  comparisonProgress,
} from "../components/ComparisonSystem";

export const SimilarityScene: React.FC<ConfusingWordContrastProps> = ({
  firstWord,
  secondWord,
  sharedStem,
  contrastingEnding,
}) => {
  const frame = useCurrentFrame();
  const split = comparisonProgress(frame, 0, 13);
  const ending = comparisonProgress(frame, 12, 22);
  const statement = comparisonProgress(frame, 22, 32);
  const maxLength = Math.max(firstWord.length, secondWord.length);

  return (
    <ComparisonCanvas name="02 Similar form, unrevealed meanings">
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 218,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 24,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 4.2,
          textAlign: "center",
          opacity: split,
        }}
      >
        LOOK CLOSELY
      </div>
      <VerticalDivider opacity={split * 0.7} />
      <ConfusingWordCard
        word={firstWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        width={300}
        height={132}
        fontSize={44}
        opacity={split}
        style={{ left: 220, top: 560, translate: `${(1 - split) * 120}px 0px` }}
        name="Neutral economic comparison card"
      />
      <ConfusingWordCard
        word={secondWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        width={300}
        height={132}
        fontSize={44}
        opacity={split}
        highlightEnding={ending > 0.04}
        endingLabel={contrastingEnding}
        style={{ left: 560, top: 560, translate: `${(1 - split) * -120}px 0px` }}
        name="Neutral economical comparison card"
      />

      <div
        style={{
          position: "absolute",
          left: 130,
          right: 130,
          top: 1060,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 74,
          lineHeight: 1.02,
          fontWeight: 700,
          letterSpacing: -3.3,
          textAlign: "center",
          opacity: statement,
        }}
      >
        SAME ROOT.
        <br />
        <span style={{ color: comparisonColors.economic }}>
          DIFFERENT MEANING.
        </span>
      </div>
    </ComparisonCanvas>
  );
};
