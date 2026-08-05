import { Interactive } from "remotion";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";

type BeforeAfterSentenceProps = {
  readonly original: string;
  readonly subject: string;
  readonly preciseVerb: string;
  readonly article: string;
  readonly preciseModifier: string;
  readonly noun: string;
  readonly reveal: number;
};

export const BeforeAfterSentence: React.FC<BeforeAfterSentenceProps> = ({
  original,
  subject,
  preciseVerb,
  article,
  preciseModifier,
  noun,
  reveal,
}) => (
  <>
    <Interactive.Div
      name="Before sentence comparison"
      style={{
        position: "absolute",
        left: 180,
        top: 570,
        width: 720,
        color: colors.red,
        fontFamily: SANS,
        fontSize: 34,
        lineHeight: 1.3,
        fontWeight: 700,
        textAlign: "center",
        opacity: 0.58,
      }}
    >
      <div
        style={{
          marginBottom: 22,
          color: colors.inkSoft,
          fontSize: 21,
          letterSpacing: 3.4,
        }}
      >
        BEFORE
      </div>
      {original}
    </Interactive.Div>

    <Interactive.Div
      name="After sentence comparison"
      style={{
        position: "absolute",
        left: 170,
        top: 880,
        width: 740,
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: 74,
        lineHeight: 1.08,
        fontWeight: 700,
        letterSpacing: -2.7,
        textAlign: "center",
        opacity: reveal,
        translate: `0px ${(1 - reveal) * 22}px`,
      }}
    >
      <div
        style={{
          marginBottom: 30,
          color: colors.greenHover,
          fontFamily: SANS,
          fontSize: 22,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: 3.6,
        }}
      >
        AFTER
      </div>
      {subject} <span style={{ color: colors.greenHover }}>{preciseVerb}</span>
      <br />
      {article} <span style={{ color: colors.greenHover }}>{preciseModifier}</span>{" "}
      {noun}.
    </Interactive.Div>
  </>
);
