import {
  CanvasImage,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { HAND, SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type CTAProps = {
  wrongAnswer: string;
  analysis: string;
  weakSkill: string;
  nextPracticeCount: number;
};

type AnalysisRowProps = {
  index: number;
  label: string;
  value: string;
  tone?: "red" | "green";
  start: number;
};

const AnalysisRow: React.FC<AnalysisRowProps> = ({
  index,
  label,
  value,
  tone = "green",
  start,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [start, start + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const color = tone === "red" ? colors.red : colors.greenDark;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "58px 1fr",
        gap: 18,
        alignItems: "center",
        minHeight: 110,
        borderTop: `1.5px dashed ${colors.rule}`,
        opacity: enter,
        translate: interpolate(
          frame,
          [start, start + 10],
          ["22px 0px", "0px 0px"],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.23, 1, 0.32, 1),
          },
        ),
      }}
    >
      <div
        style={{
          width: 42,
          height: 42,
          display: "grid",
          placeItems: "center",
          borderRadius: "50%",
          backgroundColor: tone === "red" ? colors.redSoft : colors.greenSoft,
          color,
          fontFamily: SANS,
          fontSize: 19,
          fontWeight: 900,
        }}
      >
        {index}
      </div>
      <div>
        <div
          style={{
            color: colors.inkSoft,
            fontFamily: SANS,
            fontSize: 16,
            fontWeight: 900,
            letterSpacing: 2.5,
          }}
        >
          {label}
        </div>
        <div
          style={{
            marginTop: 5,
            color,
            fontFamily: SERIF,
            fontSize: 34,
            fontWeight: 700,
            lineHeight: 1.08,
          }}
        >
          {value}
        </div>
      </div>
    </div>
  );
};

export const CTA: React.FC<CTAProps> = ({
  wrongAnswer,
  analysis,
  weakSkill,
  nextPracticeCount,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [317, 334], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const exit = interpolate(frame, [414, 425], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.77, 0, 0.175, 1),
  });
  const opacity = enter * exit;

  return (
    <div
      style={{
        position: "absolute",
        top: 408,
        left: 126,
        width: 828,
        minHeight: 1040,
        padding: "34px 42px 36px",
        border: `1.5px solid ${colors.rule}`,
        borderRadius: 18,
        backgroundColor: "rgba(255, 254, 250, 0.96)",
        boxShadow: "0 28px 70px rgba(44,44,36,0.17)",
        opacity,
        translate: interpolate(frame, [317, 334], ["0px 76px", "0px 0px"], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.23, 1, 0.32, 1),
        }),
        rotate: interpolate(frame, [317, 334], ["1.5deg", "-0.35deg"], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.23, 1, 0.32, 1),
        }),
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
        <CanvasImage
          src={staticFile("brand/nexas-emblem.png")}
          style={{ width: 46, height: 46 }}
        />
        <div>
          <div
            style={{
              color: colors.ink,
              fontFamily: SERIF,
              fontSize: 34,
              fontWeight: 750,
              lineHeight: 1,
            }}
          >
            Nexas Work
          </div>
          <div
            style={{
              marginTop: 5,
              color: colors.greenDark,
              fontFamily: SANS,
              fontSize: 15,
              fontWeight: 900,
              letterSpacing: 2.3,
            }}
          >
            PERSONAL MISTAKE ANALYSIS
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: 30,
          marginBottom: 24,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 55,
          fontWeight: 720,
          lineHeight: 1.02,
          letterSpacing: -1,
        }}
      >
        Nexas found the pattern.
      </div>

      <div
        style={{
          position: "absolute",
          top: 246,
          left: 62,
          width: 3,
          height: interpolate(frame, [330, 390], [0, 442], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.23, 1, 0.32, 1),
          }),
          background: `linear-gradient(180deg, ${colors.red} 0%, ${colors.green} 24%, ${colors.green} 100%)`,
          opacity: 0.42,
        }}
      />

      <AnalysisRow
        index={1}
        label="MISTAKE"
        value={wrongAnswer}
        tone="red"
        start={330}
      />
      <AnalysisRow index={2} label="ANALYSIS" value={analysis} start={342} />
      <AnalysisRow index={3} label="WEAK SKILL" value={weakSkill} start={354} />
      <AnalysisRow
        index={4}
        label="NEXT PRACTICE"
        value={`${nextPracticeCount} similar transformations ready`}
        start={366}
      />
      <AnalysisRow
        index={5}
        label="PROGRESS"
        value="Tracked as you improve"
        start={378}
      />

      <div
        style={{
          marginTop: 18,
          paddingTop: 22,
          borderTop: `2px solid ${colors.green}`,
          color: colors.greenDark,
          fontFamily: HAND,
          fontSize: 38,
          fontWeight: 700,
          textAlign: "center",
          opacity: interpolate(frame, [388, 402], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Nexas remembers what you miss.
      </div>
    </div>
  );
};
