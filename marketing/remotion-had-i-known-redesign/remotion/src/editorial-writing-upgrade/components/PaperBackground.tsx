import { AbsoluteFill, Interactive } from "remotion";
import { colors } from "../../theme";

export const PaperBackground: React.FC = () => (
  <AbsoluteFill name="Warm ivory editorial paper">
    <Interactive.Div
      name="Ivory paper field"
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: colors.canvas,
        backgroundImage:
          "radial-gradient(circle at 50% 18%, rgba(255,255,255,0.96), transparent 44%), linear-gradient(90deg, rgba(168,84,72,0.018), transparent 19%, transparent 81%, rgba(93,112,82,0.022))",
      }}
    />
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0, opacity: 0.045 }}
    >
      <filter id="writing-upgrade-paper-grain">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.66"
          numOctaves="3"
          seed="31"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect
        width="1080"
        height="1920"
        filter="url(#writing-upgrade-paper-grain)"
        opacity="0.8"
      />
    </svg>
    <Interactive.Div
      name="Left editorial margin"
      style={{
        position: "absolute",
        left: 112,
        top: 0,
        width: 1,
        height: 1920,
        backgroundColor: "rgba(168,84,72,0.16)",
      }}
    />
    <Interactive.Div
      name="Right editorial margin"
      style={{
        position: "absolute",
        left: 967,
        top: 0,
        width: 1,
        height: 1920,
        backgroundColor: "rgba(93,112,82,0.12)",
      }}
    />
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0 }}
    >
      <path
        d="M150 228 H930"
        stroke={colors.line}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.62"
      />
      <path
        d="M150 218 V238 M930 218 V238"
        stroke={colors.green}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.52"
      />
      <path
        d="M150 1692 H930"
        stroke={colors.line}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.46"
      />
    </svg>
  </AbsoluteFill>
);
