import { Interactive, useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { SERIF } from "../../fonts";
import { OfficialLogoLockup } from "../../i-am-agree/WorkshopAssets";
import { colors } from "../../theme";

export const TakeawayScene: React.FC = () => {
  const frame = useCurrentFrame();
  const firstLine = editorialProgress(frame, -2, 6);
  const secondLine = editorialProgress(frame, 4, 12);
  const logo = editorialProgress(frame, 10, 18);

  return (
    <Interactive.Div
      name="Phrase listening takeaway"
      style={{ position: "absolute", inset: 0 }}
    >
      <Interactive.Div
        name="Do not listen for every word"
        style={{
          position: "absolute",
          left: 220,
          top: 525,
          width: 640,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 62,
          lineHeight: 1.08,
          fontWeight: 700,
          letterSpacing: -2.6,
          textAlign: "center",
        }}
      >
        <span
          style={{
            display: "block",
            opacity: firstLine,
            translate: `0px ${(1 - firstLine) * 10}px`,
          }}
        >
          Don&rsquo;t listen for
          <br />
          every word.
        </span>
        <span
          style={{
            display: "block",
            marginTop: 24,
            color: colors.greenHover,
            fontSize: 58,
            letterSpacing: -2.4,
            whiteSpace: "nowrap",
            opacity: secondLine,
            translate: `0px ${(1 - secondLine) * 10}px`,
          }}
        >
          Listen for the phrase.
        </span>
      </Interactive.Div>

      <OfficialLogoLockup
        left={540}
        top={1015}
        large
        centered
        opacity={logo}
      />
    </Interactive.Div>
  );
};
