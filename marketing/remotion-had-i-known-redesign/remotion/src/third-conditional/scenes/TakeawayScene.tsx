import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { colors } from "../../theme";
import { OfficialLogoLockup } from "../../i-am-agree/WorkshopAssets";

export const TakeawayScene: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="Scene 6 - final takeaway and Nexas Work logo">
      <Interactive.Div
        name="Past condition past result takeaway"
        style={{
          position: "absolute",
          left: 110,
          top: 560,
          width: 720,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 80,
          lineHeight: 1.16,
          fontWeight: 700,
          letterSpacing: -2.8,
          textAlign: "center",
          opacity: interpolate(frame, [0, 7], [0.45, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [0, 9], ["0px 22px", "0px 0px"], {
            easing: Easing.bezier(0.22, 1, 0.36, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div>
          Past <span style={{ color: colors.green }}>condition.</span>
        </div>
        <div style={{ marginTop: 20 }}>
          Past <span style={{ color: colors.greenHover }}>result.</span>
        </div>
      </Interactive.Div>

      <OfficialLogoLockup
        left={470}
        top={1045}
        large
        centered
        opacity={interpolate(frame, [4, 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })}
      />
    </AbsoluteFill>
  );
};
