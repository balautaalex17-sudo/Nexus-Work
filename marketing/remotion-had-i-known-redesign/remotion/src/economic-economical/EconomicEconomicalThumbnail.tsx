import { BrandLockup } from "../recognition-recall/components/EditorialSystem";
import { colors } from "../theme";
import { SERIF } from "../fonts";
import type { ConfusingWordContrastProps } from "./content";
import {
  ComparisonCanvas,
  ConfusingWordCard,
  comparisonColors,
} from "./components/ComparisonSystem";

export const EconomicEconomicalThumbnail: React.FC<
  ConfusingWordContrastProps
> = ({
  firstWord,
  secondWord,
  sharedStem,
  contrastingEnding,
}) => {
  const maxLength = Math.max(firstWord.length, secondWord.length) + 1;

  return (
    <ComparisonCanvas name="Economic or economical thumbnail">
      <BrandLockup compact />
      <ConfusingWordCard
        word={firstWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        width={800}
        height={176}
        fontSize={64}
        style={{ left: 140, top: 520 }}
        name="Thumbnail economic word card"
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 804,
          color: comparisonColors.gold,
          fontFamily: SERIF,
          fontSize: 72,
          lineHeight: 1,
          fontWeight: 700,
          textAlign: "center",
        }}
      >
        OR
      </div>
      <ConfusingWordCard
        word={secondWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        width={800}
        height={176}
        fontSize={64}
        highlightEnding
        endingLabel={contrastingEnding}
        trailingMark="?"
        style={{ left: 140, top: 1010 }}
        name="Thumbnail economical word card"
      />
      <div
        style={{
          position: "absolute",
          left: 170,
          right: 170,
          top: 1430,
          height: 2,
          backgroundColor: colors.line,
        }}
      />
    </ComparisonCanvas>
  );
};
