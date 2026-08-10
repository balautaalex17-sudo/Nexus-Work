import { useCurrentFrame } from "remotion";
import { colors } from "../../theme";
import { needntHaveDurations } from "../content";
import {
  GrammarCanvas,
  grammarColors,
  sceneOpacity,
  sceneProgress,
} from "../components/GrammarSystem";

export const TakeawayScene: React.FC = () => {
  const frame = useCurrentFrame();
  const duration = needntHaveDurations.takeaway;
  const opacity = sceneOpacity(frame, duration, true);
  const settle = sceneProgress(frame, 0, 20);

  return (
    <GrammarCanvas
      name="Final grammar takeaway"
      section="KEEP THE ACTION CLEAR"
    >
      <div
        style={{
          position: "absolute",
          left: 170,
          top: 320,
          width: 740,
          color: colors.ink,
          fontFamily: "Fraunces Nexas",
          fontSize: 70,
          lineHeight: 1.03,
          fontWeight: 700,
          letterSpacing: -2.8,
          textAlign: "center",
          opacity,
          translate: `0px ${(1 - settle) * 14}px`,
        }}
      >
        <span style={{ color: grammarColors.forest }}>NEEDN’T HAVE</span>
        <br />= IT HAPPENED
      </div>
      <div
        style={{
          position: "absolute",
          left: 260,
          top: 710,
          width: 560,
          height: 2,
          backgroundColor: colors.line,
          opacity,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 170,
          top: 820,
          width: 740,
          color: colors.ink,
          fontFamily: "Fraunces Nexas",
          fontSize: 65,
          lineHeight: 1.04,
          fontWeight: 700,
          letterSpacing: -2.4,
          textAlign: "center",
          opacity: opacity * sceneProgress(frame, 45, 75),
        }}
      >
        <span style={{ color: grammarColors.greyInk }}>DIDN’T NEED TO</span>
        <br />= WE DON’T KNOW
      </div>
      <div
        style={{
          position: "absolute",
          left: 220,
          top: 1330,
          width: 640,
          color: colors.inkSoft,
          fontFamily: "Nunito Nexas",
          fontSize: 36,
          lineHeight: 1.24,
          fontWeight: 700,
          textAlign: "center",
          opacity: opacity * sceneProgress(frame, 145, 175),
        }}
      >
        Both are grammatical.
        <br />
        The action changes the meaning.
      </div>
    </GrammarCanvas>
  );
};
