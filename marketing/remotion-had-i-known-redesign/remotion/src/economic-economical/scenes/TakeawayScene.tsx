import { useCurrentFrame } from "remotion";
import { BrandLockup } from "../../recognition-recall/components/EditorialSystem";
import { colors } from "../../theme";
import { SERIF } from "../../fonts";
import type { ConfusingWordContrastProps } from "../content";
import {
  ComparisonCanvas,
  comparisonColors,
  comparisonProgress,
} from "../components/ComparisonSystem";

export const TakeawayScene: React.FC<ConfusingWordContrastProps> = ({
  firstWord,
  secondWord,
}) => {
  const frame = useCurrentFrame();
  const firstLine = comparisonProgress(frame, 0, 10);
  const secondLine = comparisonProgress(frame, 8, 20);
  const rule = comparisonProgress(frame, 20, 31);
  const logo = comparisonProgress(frame, 26, 38);

  return (
    <ComparisonCanvas name="08 Final economical and economic takeaway">
      <div
        style={{
          position: "absolute",
          left: 100,
          right: 100,
          top: 390,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 69,
          lineHeight: 1.06,
          fontWeight: 700,
          letterSpacing: -3.1,
          textAlign: "center",
          opacity: firstLine,
        }}
      >
        <span style={{ color: comparisonColors.economic }}>
          {firstWord[0]?.toUpperCase() + firstWord.slice(1).toLowerCase()}
        </span>{" "}
        describes
        <br />
        the economy.
      </div>
      <div
        style={{
          position: "absolute",
          left: 100,
          right: 100,
          top: 790,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 69,
          lineHeight: 1.06,
          fontWeight: 700,
          letterSpacing: -3.1,
          textAlign: "center",
          opacity: secondLine,
        }}
      >
        <span style={{ color: comparisonColors.economical }}>
          {secondWord[0]?.toUpperCase() + secondWord.slice(1).toLowerCase()}
        </span>{" "}
        describes
        <br />
        efficiency.
      </div>
      <div
        style={{
          position: "absolute",
          left: 285,
          right: 285,
          top: 1195,
          height: 3,
          backgroundColor: colors.line,
          opacity: rule,
        }}
      />
      <BrandLockup
        centered
        compact
        style={{ top: 1315, opacity: logo, scale: 0.94 }}
      />
    </ComparisonCanvas>
  );
};
