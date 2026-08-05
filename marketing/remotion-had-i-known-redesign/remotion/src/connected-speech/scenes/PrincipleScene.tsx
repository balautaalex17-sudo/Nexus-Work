import { Interactive, useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";

export const PrincipleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const firstLine = editorialProgress(frame, 0, 8);
  const secondLine = editorialProgress(frame, 7, 15);
  const transformation = editorialProgress(frame, 18, 27);
  const compression = editorialProgress(frame, 25, 36);
  const exit = editorialProgress(frame, 41, 45);

  return (
    <Interactive.Div
      name="Final listening principle"
      style={{ position: "absolute", inset: 0, opacity: 1 - exit }}
    >
      <Interactive.Div
        name="Familiar words principle"
        style={{
          position: "absolute",
          left: 220,
          top: 548,
          width: 640,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 82,
          lineHeight: 1.04,
          fontWeight: 700,
          letterSpacing: -3.2,
          textAlign: "center",
        }}
      >
        <span
          style={{
            display: "block",
            opacity: firstLine,
            translate: `0px ${(1 - firstLine) * 12}px`,
          }}
        >
          Familiar words
        </span>
        <span
          style={{
            display: "block",
            marginTop: 10,
            color: colors.greenHover,
            fontSize: 52,
            letterSpacing: -2.2,
            whiteSpace: "nowrap",
            opacity: secondLine,
            translate: `0px ${(1 - secondLine) * 12}px`,
          }}
        >
          sound different together.
        </span>
      </Interactive.Div>

      <Interactive.Div
        name="Natural speech frequency qualifier"
        style={{
          position: "absolute",
          left: 220,
          top: 873,
          width: 640,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 20,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 3.3,
          textAlign: "center",
          opacity: transformation,
        }}
      >
        OFTEN IN NATURAL SPEECH
      </Interactive.Div>

      <Interactive.Div
        name="Should have to should've transformation"
        style={{
          position: "absolute",
          left: 220,
          top: 920,
          width: 640,
          height: 108,
          borderTop: `2px solid ${colors.line}`,
          borderBottom: `2px solid ${colors.line}`,
          color: colors.ink,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 24 - compression * 10,
          fontFamily: SANS,
          fontSize: 38,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 0.7,
          opacity: transformation,
        }}
      >
        <span style={{ color: colors.green }}>SHOULD HAVE</span>
        <span style={{ color: colors.inkSoft }}>→</span>
        <span style={{ color: colors.greenHover }}>SHOULD&rsquo;VE</span>
      </Interactive.Div>
    </Interactive.Div>
  );
};
