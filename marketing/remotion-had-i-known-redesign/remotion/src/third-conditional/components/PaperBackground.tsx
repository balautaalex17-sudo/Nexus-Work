import { AbsoluteFill, Interactive } from "remotion";
import { colors } from "../../theme";
import { thirdConditionalLayout as layout } from "../layout";

export const PaperBackground: React.FC = () => (
  <AbsoluteFill name="Warm editorial paper background">
    <Interactive.Div
      name="Warm ivory paper"
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: colors.canvas,
        backgroundImage:
          "radial-gradient(circle at 50% 9%, rgba(255,255,255,0.95), transparent 39%), linear-gradient(90deg, rgba(230,220,205,0.08), transparent 28%, rgba(93,112,82,0.025) 50%, transparent 72%, rgba(230,220,205,0.08))",
      }}
    />
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0, opacity: 0.052 }}
    >
      <filter id="third-conditional-paper-grain">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.72"
          numOctaves="3"
          seed="19"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect
        width="1080"
        height="1920"
        filter="url(#third-conditional-paper-grain)"
        opacity="0.72"
      />
    </svg>
    <Interactive.Div
      name="Left paper edge"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 18,
        height: 1920,
        backgroundColor: "rgba(237,241,233,0.7)",
        boxShadow: "inset -2px 0 0 rgba(93,112,82,0.08)",
      }}
    />
    <Interactive.Div
      name="Right paper edge"
      style={{
        position: "absolute",
        right: 0,
        top: 0,
        width: 18,
        height: 1920,
        backgroundColor: "rgba(237,241,233,0.7)",
        boxShadow: "inset 2px 0 0 rgba(93,112,82,0.08)",
      }}
    />
    <Interactive.Div
      name="Lower paper field"
      style={{
        position: "absolute",
        left: 18,
        bottom: -88,
        width: 1044,
        height: 390,
        backgroundColor: "rgba(237,241,233,0.55)",
        clipPath: "polygon(0 28%, 50% 0, 100% 28%, 100% 100%, 0 100%)",
      }}
    />
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0, opacity: 0.34 }}
    >
      <path
        d={`M${layout.contentLeft} 204 H${layout.contentLeft + layout.contentWidth}`}
        stroke={colors.line}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d={`M${layout.contentLeft} 207 V181`}
        stroke={colors.green}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d={`M${layout.contentLeft + layout.contentWidth} 207 V181`}
        stroke={colors.green}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  </AbsoluteFill>
);
