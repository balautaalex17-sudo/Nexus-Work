import { useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { SANS, SERIF } from "../../fonts";
import type { ConfusingWordContrastProps } from "../content";
import {
  ComparisonCanvas,
  ConfusingWordCard,
  EconomySymbol,
  EfficiencyGauge,
  VerticalDivider,
  comparisonColors,
  comparisonProgress,
} from "../components/ComparisonSystem";

export const ComparisonScene: React.FC<ConfusingWordContrastProps> = ({
  firstWord,
  secondWord,
  sharedStem,
  contrastingEnding,
}) => {
  const frame = useCurrentFrame();
  const cards = comparisonProgress(frame, 0, 18);
  const economicSymbol = comparisonProgress(frame, 12, 43);
  const economicalSymbol = comparisonProgress(frame, 74, 105);
  const economicLabel = comparisonProgress(frame, 28, 55);
  const economicalLabel = comparisonProgress(frame, 88, 116);
  const formula = comparisonProgress(frame, 120, 140);
  const maxLength = Math.max(firstWord.length, secondWord.length);

  return (
    <ComparisonCanvas name="07 Final side-by-side comparison">
      <VerticalDivider opacity={cards * 0.82} />
      <ConfusingWordCard
        word={firstWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        tone="economic"
        width={300}
        height={118}
        fontSize={43}
        opacity={cards}
        style={{ left: 220, top: 290, translate: `${(1 - cards) * -70}px 0px` }}
        name="Economic final comparison card"
      />
      <ConfusingWordCard
        word={secondWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        tone="economical"
        width={300}
        height={118}
        fontSize={43}
        opacity={cards}
        style={{ left: 560, top: 290, translate: `${(1 - cards) * 70}px 0px` }}
        name="Economical final comparison card"
      />

      <EconomySymbol
        progress={economicSymbol}
        left={120}
        top={530}
        scale={0.58}
      />
      <EfficiencyGauge
        progress={economicalSymbol}
        left={460}
        top={530}
        scale={0.58}
      />

      <div
        style={{
          position: "absolute",
          left: 220,
          top: 1070,
          width: 300,
          color: comparisonColors.economic,
          fontFamily: SERIF,
          fontSize: 48,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: -1.8,
          textAlign: "center",
          opacity: economicLabel,
        }}
      >
        the economy
      </div>
      <div
        style={{
          position: "absolute",
          left: 560,
          top: 1070,
          width: 300,
          color: comparisonColors.economical,
          fontFamily: SERIF,
          fontSize: 48,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: -1.8,
          textAlign: "center",
          opacity: economicalLabel,
        }}
      >
        saving resources
      </div>

      <div
        style={{
          position: "absolute",
          left: 100,
          right: 100,
          top: 1390,
          paddingTop: 35,
          borderTop: `2px solid ${colors.line}`,
          color: colors.ink,
          fontFamily: SANS,
          fontSize: 43,
          lineHeight: 1.18,
          fontWeight: 800,
          letterSpacing: 0.5,
          textAlign: "center",
          opacity: formula,
        }}
      >
        {firstWord.toUpperCase()} +{" "}
        <span style={{ color: comparisonColors.gold }}>
          {contrastingEnding.toUpperCase()}
        </span>
        <br />
        <span style={{ color: colors.red }}>≠</span> same meaning
      </div>
    </ComparisonCanvas>
  );
};
