import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  CanvasImage,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";

export const StudyDesk: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <CanvasImage
        src={staticFile("visuals/study-desk.webp")}
        style={{ width: 1080, height: 1920, objectFit: "cover" }}
      />

      <Sequence from={45} durationInFrames={82} premountFor={30}>
        <Video
          src={staticFile("visuals/choice-hand.mp4")}
          trimBefore={10}
          durationInFrames={82}
          muted
          objectFit="cover"
          style={{
            width: 1080,
            height: 1920,
            opacity: interpolate(frame, [118, 127], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />
      </Sequence>

      <Sequence from={138} durationInFrames={60} premountFor={30}>
        <Video
          src={staticFile("visuals/proof-acetate.mp4")}
          trimBefore={12}
          durationInFrames={60}
          muted
          objectFit="cover"
          style={{
            width: 1080,
            height: 1920,
            opacity: interpolate(frame, [190, 198], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />
      </Sequence>

      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(44,44,36,0.07) 0%, rgba(93,112,82,0.015) 46%, rgba(44,44,36,0.11) 100%)",
          mixBlendMode: "multiply",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
