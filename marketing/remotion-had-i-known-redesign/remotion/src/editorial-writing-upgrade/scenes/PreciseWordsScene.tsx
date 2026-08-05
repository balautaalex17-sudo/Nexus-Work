import { useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { colors } from "../../theme";
import type { EditorialWritingUpgradeProps } from "../content";
import { EditorialBaseline, SceneLabel } from "../components/EditorialElements";
import { WordBlock } from "../components/WordBlock";

const capitalize = (value: string) =>
  value.length === 0 ? value : `${value[0].toUpperCase()}${value.slice(1)}`;

export const PreciseWordsScene: React.FC<EditorialWritingUpgradeProps> = ({
  subject,
  weakVerb,
  article,
  vagueModifier,
  noun,
  preciseModifier,
}) => {
  const frame = useCurrentFrame();
  const split = editorialProgress(frame, 0, 7);
  const inflate = editorialProgress(frame, 6, 17);
  const compress = editorialProgress(frame, 18, 31);
  const replace = editorialProgress(frame, 27, 39);

  return (
    <>
      <SceneLabel
        text="VAGUE INTENSIFIER"
        top={560}
        color={colors.red}
        opacity={
          editorialProgress(frame, 0, 5) *
          (1 - editorialProgress(frame, 23, 29))
        }
      />
      <SceneLabel
        text="MORE PRECISE"
        top={560}
        color={colors.greenHover}
        opacity={editorialProgress(frame, 29, 37)}
      />
      <EditorialBaseline top={895} left={220} width={640} opacity={0.62} />
      <EditorialBaseline top={1065} left={220} width={640} opacity={0.62} />

      <WordBlock
        name="Stable pollution block during precision edit"
        text={capitalize(subject)}
        left={285}
        top={770}
        width={240}
        height={112}
        tone="meaning"
        fontSize={50}
      />
      <WordBlock
        name="Generic verb awaiting its own edit"
        text={weakVerb}
        left={640}
        top={805}
        width={70}
        height={70}
        tone="generic"
        fontSize={34}
      />
      <WordBlock
        name="Article during precision edit"
        text={article}
        left={275}
        top={975}
        width={60}
        height={78}
        tone="paper"
        fontSize={40}
      />
      <WordBlock
        name="Combined vague phrase"
        text={vagueModifier}
        left={365}
        top={944}
        width={220}
        height={112}
        tone="weak"
        fontSize={50}
        hollow
        opacity={1 - split}
      />
      <WordBlock
        name="Artificial intensifier tab"
        text="very"
        left={382}
        top={917}
        width={82}
        height={52}
        tone="weak"
        fontSize={28}
        opacity={split * (1 - replace)}
        translateX={compress * 28}
        translateY={-inflate * 7 + compress * 24}
        scale={1 - compress * 0.12}
        zIndex={14}
      />
      <WordBlock
        name="Inflated vague adjective"
        text="big"
        left={455}
        top={947}
        width={130}
        height={109}
        tone="weak"
        fontSize={50}
        hollow
        opacity={split * (1 - replace)}
        translateX={compress * -28}
        scale={1 + inflate * 0.08 - compress * 0.14}
        rotate={inflate * -0.8}
        zIndex={13}
      />
      <WordBlock
        name="Precise serious replacement"
        text={preciseModifier}
        left={365}
        top={952}
        width={220}
        height={106}
        tone="precise"
        fontSize={48}
        opacity={replace}
        translateY={(1 - replace) * 18}
        scale={0.94 + replace * 0.06}
        zIndex={18}
      />
      <WordBlock
        name="Stable problem block during precision edit"
        text={`${noun}.`}
        left={615}
        top={952}
        width={190}
        height={106}
        tone="meaning"
        fontSize={46}
      />

      <svg
        width="260"
        height="150"
        viewBox="0 0 190 150"
        style={{
          position: "absolute",
          left: 345,
          top: 926,
          opacity: inflate * (1 - compress),
          zIndex: 20,
          pointerEvents: "none",
        }}
      >
        <path
          d="M12 75 H44 M33 64 L44 75 L33 86 M178 75 H146 M157 64 L146 75 L157 86"
          fill="none"
          stroke={colors.red}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </>
  );
};
