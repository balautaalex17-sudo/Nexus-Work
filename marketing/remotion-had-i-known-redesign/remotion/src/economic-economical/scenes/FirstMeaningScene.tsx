import { useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { SANS } from "../../fonts";
import type { ConfusingWordContrastProps } from "../content";
import {
  ComparisonCanvas,
  ConfusingWordCard,
  DefinitionBlock,
  EconomySymbol,
  comparisonProgress,
} from "../components/ComparisonSystem";

export const FirstMeaningScene: React.FC<ConfusingWordContrastProps> = ({
  firstWord,
  secondWord,
  sharedStem,
  firstDefinition,
}) => {
  const frame = useCurrentFrame();
  const enter = comparisonProgress(frame, 0, 10);
  const system = comparisonProgress(frame, 9, 31);
  const definition = comparisonProgress(frame, 12, 23);
  const maxLength = Math.max(firstWord.length, secondWord.length);

  return (
    <ComparisonCanvas name="04 Economic meaning system">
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
        MEANING 01
      </div>
      <ConfusingWordCard
        word={firstWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        tone="economic"
        width={640}
        height={118}
        fontSize={50}
        opacity={enter}
        style={{ left: 220, top: 260 }}
        name="Economic meaning card"
      />
      <div
        style={{
          position: "absolute",
          left: 538,
          top: 378,
          width: 4,
          height: 168 * system,
          backgroundColor: colors.line,
        }}
      />
      <EconomySymbol progress={system} left={290} top={520} />
      <DefinitionBlock
        word={firstWord}
        definition={firstDefinition}
        tone="economic"
        opacity={definition}
        top={1230}
      />
    </ComparisonCanvas>
  );
};
