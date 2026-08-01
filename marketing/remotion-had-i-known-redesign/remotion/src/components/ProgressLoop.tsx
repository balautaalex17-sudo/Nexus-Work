import { Easing, interpolate, useCurrentFrame } from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors } from "../theme";

type ProgressLoopProps = {
  recommendation: string;
};

const practiceItems = ["Had I known...", "Were I to...", "Should you need..."];
const stages = ["Mistake", "Practice", "Improvement"];

export const ProgressLoop: React.FC<ProgressLoopProps> = ({ recommendation }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [344, 360], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 132,
        left: 48,
        width: 868,
        height: 1060,
        overflow: "hidden",
        border: `1px solid ${colors.line}`,
        borderRadius: 26,
        backgroundColor: "rgba(255,254,250,0.985)",
        boxShadow: "0 22px 66px rgba(35,40,32,0.16)",
        opacity: enter,
        translate: `0px ${interpolate(enter, [0, 1], [50, 0])}px`,
      }}
    >
      <div style={{ padding: "36px 38px 0" }}>
        <div
          style={{
            color: colors.green,
            fontFamily: SANS,
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: 2.2,
          }}
        >
          NEXT STEP GENERATED
        </div>
        <div
          style={{
            marginTop: 12,
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 48,
            fontWeight: 700,
            lineHeight: 1.06,
          }}
        >
          Practise the weakness,
          <br />
          not the whole chapter.
        </div>
      </div>

      <div
        style={{
          margin: "34px 38px 0",
          padding: "24px 26px",
          borderRadius: 18,
          backgroundColor: colors.greenSoft,
        }}
      >
        <div
          style={{
            color: colors.greenDark,
            fontFamily: SANS,
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: 1.8,
          }}
        >
          PERSONAL PRACTICE SET
        </div>
        <div
          style={{
            marginTop: 8,
            color: colors.ink,
            fontFamily: SANS,
            fontSize: 26,
            fontWeight: 800,
          }}
        >
          {recommendation}
        </div>
      </div>

      <div style={{ margin: "22px 38px 0", display: "grid", gap: 10 }}>
        {practiceItems.map((item, index) => {
          const row = interpolate(
            frame,
            [366 + index * 12, 376 + index * 12],
            [0, 1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            },
          );

          return (
            <div
              key={item}
              style={{
                height: 90,
                display: "grid",
                gridTemplateColumns: "58px 1fr 28px",
                alignItems: "center",
                padding: "0 24px 0 18px",
                border: `1px solid ${colors.line}`,
                borderRadius: 14,
                backgroundColor: colors.surface,
                opacity: row,
                translate: `${interpolate(row, [0, 1], [20, 0])}px 0px`,
              }}
            >
              <div
                style={{
                  color: colors.inkSoft,
                  fontFamily: SANS,
                  fontSize: 15,
                  fontWeight: 800,
                }}
              >
                {String(index + 1).padStart(2, "0")}
              </div>
              <div
                style={{
                  color: colors.ink,
                  fontFamily: SERIF,
                  fontSize: 28,
                  fontWeight: 700,
                }}
              >
                {item}
              </div>
              <div
                style={{
                  width: 22,
                  height: 22,
                  border: `2px solid ${index === 0 ? colors.green : colors.line}`,
                  borderRadius: "50%",
                  backgroundColor: index === 0 ? colors.green : "transparent",
                  boxShadow:
                    index === 0 ? `inset 0 0 0 5px ${colors.surface}` : "none",
                }}
              />
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "relative",
          margin: "36px 54px 0",
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 15,
            left: "16.66%",
            right: "16.66%",
            height: 2,
            backgroundColor: colors.line,
          }}
        >
          <div
            style={{
              width: `${interpolate(frame, [398, 432], [0, 100], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}%`,
              height: "100%",
              backgroundColor: colors.green,
            }}
          />
        </div>
        {stages.map((stage, index) => {
          const active = interpolate(
            frame,
            [398 + index * 15, 406 + index * 15],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          );
          return (
            <div key={stage} style={{ position: "relative", textAlign: "center" }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  margin: "0 auto",
                  border: `2px solid ${active > 0.5 ? colors.green : colors.line}`,
                  borderRadius: "50%",
                  backgroundColor: active > 0.5 ? colors.green : colors.surface,
                  boxShadow: `0 0 0 ${interpolate(active, [0, 1], [0, 6])}px ${colors.greenSoft}`,
                }}
              />
              <div
                style={{
                  marginTop: 13,
                  color: active > 0.5 ? colors.greenDark : colors.inkSoft,
                  fontFamily: SANS,
                  fontSize: 17,
                  fontWeight: 800,
                }}
              >
                {stage}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          left: 38,
          right: 38,
          bottom: 28,
          paddingTop: 19,
          borderTop: `1px solid ${colors.line}`,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 20,
          fontWeight: 700,
          textAlign: "center",
        }}
      >
        Every mistake tells Nexas what you need next.
      </div>
    </div>
  );
};
