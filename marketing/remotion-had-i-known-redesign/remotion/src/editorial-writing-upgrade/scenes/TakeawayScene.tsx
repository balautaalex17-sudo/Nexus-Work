import { Interactive, useCurrentFrame } from "remotion";
import { editorialProgress } from "../../animation";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";
import { OfficialLogoLockup } from "../../i-am-agree/WorkshopAssets";

export const TakeawayScene: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = editorialProgress(frame, -4, 8);
  const underline = editorialProgress(frame, 10, 22);
  const logo = editorialProgress(frame, 15, 27);

  return (
    <>
      <Interactive.Div
        name="Final writing precision takeaway"
        style={{
          position: "absolute",
          left: 150,
          top: 548,
          width: 780,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 88,
          lineHeight: 1.08,
          fontWeight: 700,
          letterSpacing: -3.5,
          textAlign: "center",
          opacity: enter,
          translate: `0px ${(1 - enter) * 24}px`,
        }}
      >
        <span style={{ display: "block" }}>Remove filler.</span>
        <span
          style={{
            display: "block",
            fontSize: 60,
            letterSpacing: -2.4,
            whiteSpace: "nowrap",
          }}
        >
          Choose precise words.
        </span>
      </Interactive.Div>

      <Interactive.Div
        name="Precise words underline"
        style={{
          position: "absolute",
          left: 340,
          top: 776,
          width: 400 * underline,
          height: 6,
          borderRadius: 999,
          backgroundColor: colors.green,
          opacity: underline * 0.72,
        }}
      />

      <OfficialLogoLockup
        left={540}
        top={1042}
        large
        centered
        opacity={logo}
      />

      <Interactive.Div
        name="Writing upgrade series label"
        style={{
          position: "absolute",
          left: 150,
          top: 1232,
          width: 780,
          color: colors.greenHover,
          fontFamily: SANS,
          fontSize: 23,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: 3.8,
          textAlign: "center",
          opacity: editorialProgress(frame, 20, 31),
        }}
      >
        WRITING UPGRADE 01
      </Interactive.Div>
    </>
  );
};
