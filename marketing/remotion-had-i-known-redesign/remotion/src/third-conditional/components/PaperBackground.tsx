import { AbsoluteFill, Interactive, useCurrentFrame } from "remotion";
import { colors } from "../../theme";

export const PaperBackground: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="Warm editorial paper background">
      <Interactive.Div
        name="Warm ivory paper"
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: colors.canvas,
          backgroundImage:
            "radial-gradient(circle at 18% 9%, rgba(255,255,255,0.95), transparent 38%), linear-gradient(108deg, rgba(230,220,205,0.13), transparent 34%, rgba(93,112,82,0.035) 79%, transparent)",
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
        name="Sage paper binding"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 34,
          height: 1920,
          backgroundColor: colors.greenSoft,
          boxShadow: "inset -2px 0 0 rgba(93,112,82,0.12)",
        }}
      />
      <Interactive.Div
        name="Lower paper field"
        style={{
          position: "absolute",
          left: 34,
          bottom: -88,
          width: 1046,
          height: 390,
          backgroundColor: "rgba(237,241,233,0.55)",
          clipPath: "polygon(0 32%, 72% 0, 100% 24%, 100% 100%, 0 100%)",
          translate: `0px ${Math.sin(frame / 34) * 1.2}px`,
        }}
      />
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0, opacity: 0.34 }}
      >
        <path
          d="M91 204 H849"
          stroke={colors.line}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M90 207 V174"
          stroke={colors.green}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M850 207 V184"
          stroke={colors.line}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </AbsoluteFill>
  );
};
