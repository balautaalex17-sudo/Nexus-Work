import type { Caption } from "@remotion/captions";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { SANS } from "../fonts";
import { colors } from "../theme";

const captions: Caption[] = [
  {
    text: "No ‘if’. Which answer?",
    startMs: 30,
    endMs: 650,
    timestampMs: null,
    confidence: null,
  },
  {
    text: "Had I known the exam was today…",
    startMs: 650,
    endMs: 2280,
    timestampMs: null,
    confidence: null,
  },
  {
    text: "B. Would have studied.",
    startMs: 4800,
    endMs: 6200,
    timestampMs: null,
    confidence: null,
  },
  {
    text: "Had I known means if I had known.",
    startMs: 6650,
    endMs: 8550,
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
        top: 1480,
        left: 150,
        width: 720,
        padding: "14px 22px 13px",
        borderRadius: 8,
        backgroundColor: "rgba(44, 44, 36, 0.88)",
        color: colors.surface,
        fontFamily: SANS,
        fontSize: 31,
        fontWeight: 700,
        lineHeight: 1.15,
        textAlign: "center",
        opacity: interpolate(
          frame,
          [startFrame, startFrame + 4, endFrame - 5, endFrame],
          [0, 1, 1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.23, 1, 0.32, 1),
          },
        ),
        translate: interpolate(
          frame,
          [startFrame, startFrame + 5],
          ["0px 8px", "0px 0px"],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.23, 1, 0.32, 1),
          },
        ),
      }}
    >
      {active.text}
    </div>
  );
};
