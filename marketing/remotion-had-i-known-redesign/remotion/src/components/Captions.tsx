import type { Caption } from "@remotion/captions";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { SANS } from "../fonts";
import { colors } from "../theme";

const captions: Caption[] = [
  {
    text: "Had I known the exam was today...",
    startMs: 1567,
    endMs: 3200,
    timestampMs: null,
    confidence: null,
  },
  {
    text: "B. Would have studied.",
    startMs: 4200,
    endMs: 5600,
    timestampMs: null,
    confidence: null,
  },
  {
    text: "Had I known means if I had known.",
    startMs: 6133,
    endMs: 8000,
    timestampMs: null,
    confidence: null,
  },
];

export const CaptionTrack: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowMs = (frame / fps) * 1000;
  const active = captions.find((caption) => nowMs >= caption.startMs && nowMs < caption.endMs);

  if (!active) return null;

  const startFrame = (active.startMs / 1000) * fps;
  const endFrame = (active.endMs / 1000) * fps;

  return (
    <div
      style={{
        position: "absolute",
        top: 1580,
        left: 130,
        width: 820,
        padding: "12px 20px 13px",
        borderRadius: 10,
        backgroundColor: "rgba(44,44,36,0.9)",
        color: colors.white,
        fontFamily: SANS,
        fontSize: 28,
        fontWeight: 700,
        lineHeight: 1.2,
        textAlign: "center",
        opacity: interpolate(
          frame,
          [startFrame, startFrame + 3, endFrame - 4, endFrame],
          [0, 1, 1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        ),
      }}
    >
      {active.text}
    </div>
  );
};
