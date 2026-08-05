import { useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { colors } from "../../theme";
import type { EditorialWritingUpgradeProps } from "../content";
import {
  EditorialBaseline,
  EditorialBrackets,
  SceneLabel,
} from "../components/EditorialElements";
import { WordBlock } from "../components/WordBlock";

const capitalize = (value: string) =>
  value.length === 0 ? value : `${value[0].toUpperCase()}${value.slice(1)}`;

export const RemoveFillerScene: React.FC<EditorialWritingUpgradeProps> = ({
  filler,
  subject,
  weakVerb,
  article,
  vagueModifier,
  noun,
}) => {
  const frame = useCurrentFrame();
  const identify = editorialProgress(frame, 0, 7);
  const remove = editorialProgress(frame, 8, 25);
  const closeGap = editorialProgress(frame, 13, 29);
  const capitalise = editorialProgress(frame, 22, 30);

  return (
    <>
      <SceneLabel
        text="FILLER"
        top={560}
        color={colors.red}
        opacity={identify * (1 - editorialProgress(frame, 18, 27))}
      />
      <EditorialBaseline
        top={895}
        left={220}
        width={640}
        opacity={0.6}
      />
      <EditorialBaseline
        top={1065}
        left={220}
        width={640}
        opacity={0.6}
      />
      <EditorialBrackets
        left={220}
        top={747 - remove * 145}
        width={160}
        height={122}
        opacity={identify * (1 - remove)}
      />

      <WordBlock
        name="Filler phrase lifted from sentence"
        text={filler}
        left={220}
        top={747}
        width={160}
        height={122}
        tone="weak"
        fontSize={48}
        opacity={1 - editorialProgress(frame, 17, 27)}
        translateY={-remove * 145}
        rotate={-1.2 + remove * 0.8}
      />

      <WordBlock
        name="Lowercase subject before edit"
        text={subject}
        left={400}
        top={770}
        width={240}
        height={112}
        tone="meaning"
        opacity={1 - capitalise}
        fontSize={50}
        translateX={-115 * closeGap}
      />
      <WordBlock
        name="Capitalized subject after filler removal"
        text={capitalize(subject)}
        left={400}
        top={770}
        width={240}
        height={112}
        tone="meaning"
        opacity={capitalise}
        fontSize={50}
        translateX={-115 * closeGap}
      />
      <WordBlock
        name="Generic verb after filler removal"
        text={weakVerb}
        left={690}
        top={805}
        width={70}
        height={70}
        tone="generic"
        fontSize={34}
        translateX={-50 * closeGap}
      />
      <WordBlock
        name="Article after filler removal"
        text={article}
        left={275}
        top={975}
        width={60}
        height={78}
        tone="paper"
        fontSize={40}
      />
      <WordBlock
        name="Vague wording after filler removal"
        text={vagueModifier}
        left={365}
        top={944}
        width={220}
        height={112}
        tone="weak"
        fontSize={50}
        hollow
      />
      <WordBlock
        name="Problem meaning after filler removal"
        text={`${noun}.`}
        left={615}
        top={952}
        width={190}
        height={106}
        tone="meaning"
        fontSize={46}
      />
    </>
  );
};
