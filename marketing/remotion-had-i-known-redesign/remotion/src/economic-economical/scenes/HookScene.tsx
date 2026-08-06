import { interpolate, useCurrentFrame } from "remotion";
import type { ConfusingWordContrastProps } from "../content";
import {
  ComparisonCanvas,
  ConfusingWordCard,
  EditorialHeadline,
  comparisonEase,
  comparisonProgress,
} from "../components/ComparisonSystem";

export const HookScene: React.FC<ConfusingWordContrastProps> = ({
  firstWord,
  secondWord,
  sharedStem,
}) => {
  const frame = useCurrentFrame();
  const separate = comparisonProgress(frame, 0, 25);
  const cardOpacity = 1;
  const maxLength = Math.max(firstWord.length, secondWord.length);

  return (
    <ComparisonCanvas name="01 Hook: deceptively similar words">
      <EditorialHeadline
        name="These words are not the same hook"
        top={255}
        fontSize={92}
        opacity={1}
      >
        THESE WORDS
        <br />
        ARE NOT THE SAME.
      </EditorialHeadline>

      <ConfusingWordCard
        word={firstWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        opacity={cardOpacity}
        width={640}
        style={{
          left: 220,
          top: 805,
          translate: `0px ${interpolate(separate, [0, 1], [-8, -91], {
            easing: comparisonEase,
          })}px`,
          rotate: `${interpolate(separate, [0, 1], [-0.35, -0.8])}deg`,
          backgroundColor: "rgba(255,254,250,0.72)",
          zIndex: 20,
        }}
        name="Aligned economic hook card"
      />
      <ConfusingWordCard
        word={secondWord}
        sharedLength={sharedStem.length}
        maxLength={maxLength}
        opacity={cardOpacity}
        width={640}
        style={{
          left: 220,
          top: 805,
          translate: `0px ${interpolate(separate, [0, 1], [8, 91], {
            easing: comparisonEase,
          })}px`,
          rotate: `${interpolate(separate, [0, 1], [0.35, 0.8])}deg`,
          backgroundColor: "rgba(255,254,250,0.72)",
          zIndex: 19,
        }}
        name="Aligned economical hook card"
      />
    </ComparisonCanvas>
  );
};
