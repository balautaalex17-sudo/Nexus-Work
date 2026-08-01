import type { Caption } from "@remotion/captions";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { SANS } from "../fonts";
import { colors } from "../theme";

const captions: Caption[] = [
  {
    text: "Had I known the exam was today...",
    startMs: 1867,
    endMs: 3440,
    timestampMs: null,
    confidence: null,
  },
  {
    text: "B. Would have studied.",
    startMs: 5100,
    endMs: 6453,
    timestampMs: null,
    confidence: null,
  },
  {
    text: "Had I known means if I had known.",
    startMs: 7567,
    endMs: 9332,
    timestampMs: null,
    confidence: null,
  },
];

export const CaptionTrack: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowMs = (frame / fps) * 1000;
  const active = captions.find(
    (caption) => nowMs >= caption.startMs && nowMs < caption.endMs,
  );

  if (!active) return null;

  const startFrame = (active.startMs / 1000) * fps;
  const endFrame = (active.endMs / 1000) * fps;

  return (
    <div
      style={{
        position: "absolute",
        top: 1510,
        left: 148,
        width: 784,
        padding: "14px 22px 15px",
        border: `1px solid ${colors.lineDark}`,
        borderRadius: 12,
        backgroundColor: "rgba(17,21,15,0.92)",
        boxShadow: "0 12px 30px rgba(0,0,0,0.2)",
        color: colors.white,
        fontFamily: SANS,
        fontSize: 29,
        fontWeight: 700,
        lineHeight: 1.2,
        textAlign: "center",
        opacity: interpolate(
          frame,
          [startFrame, startFrame + 4, endFrame - 5, endFrame],
          [0, 1, 1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        ),
        translate: interpolate(
          frame,
          [startFrame, startFrame + 5],
          ["0px 9px", "0px 0px"],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          },
        ),
      }}
    >
      {active.text}
    </div>
  );
};
