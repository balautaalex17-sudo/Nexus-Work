import { AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { SERIF } from "../../fonts";
import { OfficialLogoLockup } from "../../i-am-agree/WorkshopAssets";
import { colors } from "../../theme";
import { thirdConditionalLayout as layout } from "../layout";

export const TakeawayScene: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="Scene 6 - final takeaway and Nexas Work logo">
      <Interactive.Div
        name="Past condition past result takeaway"
        style={{
          position: "absolute",
          left: layout.contentLeft,
          top: 560,
          width: layout.contentWidth,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 86,
          lineHeight: 1.16,
          fontWeight: 700,
          letterSpacing: -2.6,
          textAlign: "center",
          opacity: interpolate(frame, [0, 16], [0.35, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [0, 18], ["0px 14px", "0px 0px"], {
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
        left={layout.centerX}
        top={1045}
        large
        centered
        opacity={interpolate(frame, [8, 24], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })}
      />
    </AbsoluteFill>
  );
};
