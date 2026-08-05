import { useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { colors } from "../../theme";
import type { EditorialWritingUpgradeProps } from "../content";
import { originalSentence } from "../content";
import { BeforeAfterSentence } from "../components/BeforeAfterSentence";

const capitalize = (value: string) =>
  value.length === 0 ? value : `${value[0].toUpperCase()}${value.slice(1)}`;

export const FinalRevealScene: React.FC<EditorialWritingUpgradeProps> = (
  props,
) => {
  const frame = useCurrentFrame();
  const reveal = editorialProgress(frame, 4, 32);
  const exit = editorialProgress(frame, 54, 60);

  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - exit }}>
      <BeforeAfterSentence
        original={originalSentence(props)}
        subject={capitalize(props.subject)}
        preciseVerb={props.preciseVerb}
        article={props.article}
        preciseModifier={props.preciseModifier}
        noun={props.noun}
        reveal={reveal}
      />
      <svg
        width="90"
        height="110"
        viewBox="0 0 90 110"
        style={{
          position: "absolute",
          left: 495,
          top: 732,
          opacity: editorialProgress(frame, 7, 18) * 0.7,
        }}
      >
        <path
          d="M45 3 V91 M31 77 L45 93 L59 77"
          fill="none"
          stroke={colors.green}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="110"
          strokeDashoffset={110 * (1 - reveal)}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: 267,
          top: 1168,
          width: 546 * reveal,
          height: 5,
          borderRadius: 999,
          backgroundColor: colors.green,
          opacity: reveal * 0.68,
        }}
      />
    </div>
  );
};
