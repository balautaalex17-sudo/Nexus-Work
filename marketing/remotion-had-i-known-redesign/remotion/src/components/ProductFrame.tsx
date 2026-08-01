import type { ReactNode } from "react";
import {
  AbsoluteFill,
  CanvasImage,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { SERIF, SANS } from "../fonts";
import { colors, productViewport } from "../theme";

type ProductFrameProps = {
  children: ReactNode;
};

const phaseLabels = ["ANSWER", "DETECT", "EXPLAIN", "PRACTICE"] as const;

export const ProductFrame: React.FC<ProductFrameProps> = ({ children }) => {
  const frame = useCurrentFrame();
  const activePhase = frame < 150 ? 0 : frame < 195 ? 1 : frame < 345 ? 2 : 3;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.canvas }}>
      <AbsoluteFill
        style={{
          opacity: 0.15,
          backgroundImage:
            "repeating-linear-gradient(90deg, transparent 0, transparent 89px, rgba(255,255,255,0.11) 90px)",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 70,
          left: 72,
          right: 72,
          height: 76,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          color: colors.white,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 17 }}>
          <div
            style={{
              width: 54,
              height: 54,
              display: "grid",
              placeItems: "center",
              borderRadius: 14,
              backgroundColor: colors.paper,
            }}
          >
            <CanvasImage
              src={staticFile("brand/nexas-emblem.png")}
              style={{ width: 35, height: 35 }}
            />
          </div>
          <div>
            <div
              style={{
                fontFamily: SERIF,
                fontSize: 38,
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              Nexas Work
            </div>
            <div
              style={{
                marginTop: 7,
                color: colors.greenBright,
                fontFamily: SANS,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: 2.4,
              }}
            >
              MISTAKE → NEXT PRACTICE
            </div>
          </div>
        </div>

        <div
          style={{
            padding: "10px 16px",
            border: `1px solid ${colors.lineDark}`,
            borderRadius: 999,
            color: colors.greenBright,
            fontFamily: SANS,
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: 1.8,
          }}
        >
          C1 · PROFILE
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: productViewport.top,
          left: productViewport.left,
          width: productViewport.width,
          height: productViewport.height,
          overflow: "hidden",
          border: `1px solid ${colors.lineDark}`,
          borderRadius: productViewport.radius,
          backgroundColor: colors.paper,
          boxShadow: "0 42px 100px rgba(0,0,0,0.34)",
          scale: interpolate(frame, [0, 55], [0.965, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
          translate: `0px ${interpolate(
            frame,
            [0, 42, 54, 74],
            [48, 0, 0, -92],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            },
          )}px`,
        }}
      >
        <AbsoluteFill>
          <CanvasImage
            src={staticFile("ui/nexas-exercise.png")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 24%",
              filter: "saturate(0.7) contrast(0.9)",
              opacity: interpolate(frame, [0, 20, 168, 190], [0.52, 0.34, 0.34, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              scale: interpolate(frame, [0, 170], [1.08, 1.14], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                output: "perceptual-scale",
              }),
            }}
          />
          <CanvasImage
            src={staticFile("ui/nexas-mistakes.png")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 46%",
              filter: "saturate(0.72) contrast(0.9)",
              opacity: interpolate(
                frame,
                [164, 192, 336, 366],
                [0, 0.38, 0.38, 0],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                },
              ),
              scale: interpolate(frame, [164, 350], [1.08, 1.16], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                output: "perceptual-scale",
              }),
            }}
          />
          <CanvasImage
            src={staticFile("ui/nexas-dashboard.png")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "50% 34%",
              filter: "saturate(0.72) contrast(0.9)",
              opacity: interpolate(frame, [334, 366], [0, 0.42], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              scale: interpolate(frame, [334, 449], [1.1, 1.15], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                output: "perceptual-scale",
              }),
            }}
          />
          <AbsoluteFill style={{ backgroundColor: "rgba(245,243,236,0.40)" }} />
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 340,
              background:
                "linear-gradient(180deg, rgba(245,243,236,0) 0%, rgba(245,243,236,0.96) 52%, #F5F3EC 100%)",
            }}
          />
        </AbsoluteFill>

        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 38px",
            borderBottom: `1px solid ${colors.line}`,
            backgroundColor: "rgba(255,254,250,0.94)",
          }}
        >
          <div
            style={{
              color: colors.ink,
              fontFamily: SANS,
              fontSize: 17,
              fontWeight: 700,
              letterSpacing: 2.1,
            }}
          >
            NEXAS / DIAGNOSTIC
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {phaseLabels.map((label, index) => (
              <div
                key={label}
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  backgroundColor:
                    index <= activePhase ? colors.green : colors.line,
                }}
              />
            ))}
          </div>
        </div>

        {children}

        <div
          style={{
            position: "absolute",
            left: 36,
            right: 36,
            bottom: 25,
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 8,
          }}
        >
          {phaseLabels.map((label, index) => (
            <div key={label}>
              <div
                style={{
                  height: 4,
                  borderRadius: 999,
                  backgroundColor:
                    index <= activePhase ? colors.green : colors.line,
                }}
              />
              <div
                style={{
                  marginTop: 8,
                  color: index === activePhase ? colors.greenDark : colors.inkSoft,
                  fontFamily: SANS,
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 1.4,
                  textAlign: "center",
                }}
              >
                {label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
