import { useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { needntHaveDurations } from "../content";
import {
  EditorialHeadline,
  GrammarCanvas,
  grammarColors,
  sceneOpacity,
  sceneProgress,
} from "../components/GrammarSystem";

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const duration = needntHaveDurations.hook;
  const inequality = sceneProgress(frame, 17, 31);
  const opacity = sceneOpacity(frame, duration, true);

  return (
    <GrammarCanvas name="Hook: almost the same is not the same">
      <EditorialHeadline
        name="Immediate meaning-contrast hook"
        top={300}
        fontSize={94}
        opacity={opacity}
        style={{ translate: `0px ${(1 - sceneProgress(frame, 0, 10)) * 12}px` }}
      >
        THESE LOOK
        <br />
        ALMOST THE SAME.
        <br />
        <span style={{ color: grammarColors.warmRed }}>THEY AREN’T.</span>
      </EditorialHeadline>
      <div
        style={{
          position: "absolute",
          left: 220,
          top: 1040,
          width: 640,
          color: colors.ink,
          fontFamily: "Nunito Nexas",
          fontSize: 42,
          lineHeight: 1.35,
          fontWeight: 800,
          textAlign: "center",
          opacity,
        }}
      >
        <div>NEEDN’T HAVE</div>
        <div
          style={{
            margin: "24px auto",
            color: inequality > 0.5 ? grammarColors.warmRed : colors.inkSoft,
            fontFamily: "Fraunces Nexas",
            fontSize: 72,
            lineHeight: 0.8,
            rotate: `${(1 - inequality) * -5}deg`,
          }}
        >
          {inequality > 0.5 ? "≠" : "≈"}
        </div>
        <div>DIDN’T NEED TO</div>
      </div>
    </GrammarCanvas>
  );
};
