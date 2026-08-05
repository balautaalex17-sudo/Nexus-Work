import { useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import type { EditorialWritingUpgradeProps } from "../content";
import { originalBlockLayout } from "../layout";
import { EditorialBaseline, SceneLabel } from "../components/EditorialElements";
import { WordBlock } from "../components/WordBlock";

export const WeakSentenceScene: React.FC<EditorialWritingUpgradeProps> = ({
  filler,
  subject,
  weakVerb,
  article,
  vagueModifier,
  noun,
}) => {
  const frame = useCurrentFrame();
  const enter = editorialProgress(frame, -4, 4);
  const exit = editorialProgress(frame, 49, 53);
  const inflated = editorialProgress(frame, 13, 25);

  return (
    <>
      <SceneLabel
        text="GRAMMATICALLY CORRECT"
        top={560}
        opacity={enter * (1 - exit)}
      />
      <EditorialBaseline
        top={895}
        left={220}
        width={640}
        tone="weak"
        opacity={0.52 * enter * (1 - exit)}
      />
      <EditorialBaseline
        top={1065}
        left={220}
        width={640}
        tone="weak"
        opacity={0.52 * enter * (1 - exit)}
      />

      <WordBlock
        name="Unnecessary filler block"
        text={filler}
        left={originalBlockLayout.filler.left}
        top={747}
        width={originalBlockLayout.filler.width}
        height={122}
        tone="weak"
        fontSize={48}
        opacity={editorialProgress(frame, -4, 2)}
        translateY={-9 - enter * 5}
        rotate={-1.2}
        scale={1.03}
      />
      <WordBlock
        name="Stable pollution meaning block"
        text={subject}
        left={originalBlockLayout.subject.left}
        top={770}
        width={originalBlockLayout.subject.width}
        tone="meaning"
        height={112}
        fontSize={50}
        opacity={editorialProgress(frame, -3, 3)}
      />
      <WordBlock
        name="Generic is connector block"
        text={weakVerb}
        left={originalBlockLayout.weakVerb.left}
        top={805}
        width={originalBlockLayout.weakVerb.width}
        height={70}
        tone="generic"
        fontSize={34}
        opacity={editorialProgress(frame, -2, 4)}
      />
      <WordBlock
        name="Article block"
        text={article}
        left={originalBlockLayout.article.left}
        top={975}
        width={originalBlockLayout.article.width}
        height={78}
        tone="paper"
        fontSize={40}
        opacity={editorialProgress(frame, -1, 5)}
      />
      <WordBlock
        name="Inflated vague wording block"
        text={vagueModifier}
        left={originalBlockLayout.vagueModifier.left}
        top={944}
        width={originalBlockLayout.vagueModifier.width}
        height={112}
        tone="weak"
        fontSize={50}
        opacity={editorialProgress(frame, 0, 6)}
        scale={1 + inflated * 0.035}
        rotate={inflated * -0.8}
        hollow
      />
      <WordBlock
        name="Stable problem meaning block"
        text={`${noun}.`}
        left={originalBlockLayout.noun.left}
        top={952}
        width={originalBlockLayout.noun.width}
        tone="meaning"
        height={106}
        fontSize={46}
        opacity={editorialProgress(frame, 1, 7)}
      />

      <SceneLabel
        text="NOT PRECISE"
        top={1168}
        color="#A85448"
        opacity={editorialProgress(frame, 18, 27) * (1 - exit)}
      />
    </>
  );
};
