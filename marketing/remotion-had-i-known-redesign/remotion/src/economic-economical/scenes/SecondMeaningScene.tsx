import { useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { SANS } from "../../fonts";
import type { ConfusingWordContrastProps } from "../content";
import {
  ComparisonCanvas,
  ConfusingWordCard,
  DefinitionBlock,
  EfficiencyGauge,
  comparisonProgress,
} from "../components/ComparisonSystem";

export const SecondMeaningScene: React.FC<ConfusingWordContrastProps> = ({
  firstWord,
  secondWord,
  sharedStem,
  secondDefinition,
  secondDetail,
}) => {
  const frame = useCurrentFrame();
  const enter = comparisonProgress(frame, 0, 9);
  const gauge = comparisonProgress(frame, 7, 27);
  const definition = comparisonProgress(frame, 12, 23);
  const detail = comparisonProgress(frame, 22, 34);
  const maxLength = Math.max(firstWord.length, secondWord.length);

  return (
    <ComparisonCanvas name="06 Economical meaning system">
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 185,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 23,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 4,
          textAlign: "center",
          opacity: enter,
        }}
      >
        MEANING 02
      </div>
      <ConfusingWordCard
        word={secondWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        tone="economical"
        width={640}
        height={118}
        fontSize={50}
        opacity={enter}
        style={{ left: 220, top: 260 }}
        name="Economical meaning card"
      />
      <EfficiencyGauge progress={gauge} left={290} top={515} />
      <DefinitionBlock
        word={secondWord}
        definition={secondDefinition}
        tone="economical"
        opacity={definition}
        top={1180}
      />
      <div
        style={{
          position: "absolute",
          left: 120,
          right: 120,
          top: 1395,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 37,
          lineHeight: 1.16,
          fontWeight: 700,
          textAlign: "center",
          opacity: detail,
        }}
      >
        {secondDetail}
      </div>
    </ComparisonCanvas>
  );
};
