import { useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { colors } from "../../theme";
import type { EditorialWritingUpgradeProps } from "../content";
import { EditorialBaseline, SceneLabel } from "../components/EditorialElements";
import { WordBlock } from "../components/WordBlock";

const capitalize = (value: string) =>
  value.length === 0 ? value : `${value[0].toUpperCase()}${value.slice(1)}`;

export const PreciseVerbScene: React.FC<EditorialWritingUpgradeProps> = ({
  subject,
  weakVerb,
  article,
  noun,
  preciseVerb,
  preciseModifier,
}) => {
  const frame = useCurrentFrame();
  const strain = editorialProgress(frame, 0, 14);
  const replace = editorialProgress(frame, 14, 49);

  return (
    <>
      <SceneLabel
        text="GENERIC CONNECTOR"
        top={560}
        color={colors.inkSoft}
        opacity={
          editorialProgress(frame, 0, 5) *
          (1 - editorialProgress(frame, 12, 22))
        }
      />
      <SceneLabel
        text="PRECISE VERB"
        top={560}
        color={colors.greenHover}
        opacity={editorialProgress(frame, 25, 40)}
      />
      <EditorialBaseline
        top={895}
        left={220}
        width={640}
        tone="precise"
        opacity={0.45 + replace * 0.3}
      />
      <EditorialBaseline
        top={1065}
        left={220}
        width={640}
        tone="precise"
        opacity={0.45 + replace * 0.3}
      />

      <WordBlock
        name="Pollution subject connected by verb"
        text={capitalize(subject)}
        left={285 + 45 * replace}
        top={770}
        width={240}
        height={112}
        tone="meaning"
        fontSize={50}
      />
      <WordBlock
        name="Article connected by verb"
        text={article}
        left={275}
        top={975}
        width={60}
        height={78}
        tone="paper"
        fontSize={40}
      />
      <WordBlock
        name="Precise adjective retained"
        text={preciseModifier}
        left={365}
        top={952}
        width={220}
        height={106}
        tone="precise"
        fontSize={48}
      />
      <WordBlock
        name="Problem object connected by verb"
        text={`${noun}.`}
        left={615}
        top={952}
        width={190}
        height={106}
        tone="meaning"
        fontSize={46}
      />

      <svg
        width="164"
        height="80"
        viewBox="0 0 164 80"
        style={{
          position: "absolute",
          left: 525 + 45 * replace,
          top: 800,
          width: 115 - 85 * replace,
          opacity: 1 - replace,
          zIndex: 5,
          overflow: "visible",
        }}
      >
        <path
          d={`M0 14 Q82 ${14 + strain * 30} 164 14`}
          fill="none"
          stroke={colors.inkSoft}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      <WordBlock
        name="Weak is bridge"
        text={weakVerb}
        left={640}
        top={805 + strain * 11}
        width={70}
        height={70}
        tone="generic"
        fontSize={34}
        opacity={1 - replace}
        scale={1 - replace * 0.15}
        zIndex={12}
      />
      <WordBlock
        name="Stronger poses verb block"
        text={preciseVerb}
        left={600}
        top={770}
        width={150}
        height={112}
        tone="precise"
        fontSize={50}
        opacity={replace}
        translateY={(1 - replace) * 19}
        scale={0.91 + replace * 0.09}
        zIndex={16}
      />

      <svg
        width="164"
        height="40"
        viewBox="0 0 164 40"
        style={{
          position: "absolute",
          left: 525 + 45 * replace,
          top: 850,
          width: 115 - 85 * replace,
          opacity: replace * 0.52,
          zIndex: 6,
        }}
      >
        <path
          d="M0 10 H164"
          fill="none"
          stroke={colors.green}
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </>
  );
};
