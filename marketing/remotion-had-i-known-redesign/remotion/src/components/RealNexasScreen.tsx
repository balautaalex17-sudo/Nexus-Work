import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";

type RealNexasScreenProps = {
  blankCapture: string;
  selectedCapture: string;
  reviewCapture: string;
  mistakeCapture: string;
};

type CaptureLayerProps = {
  src: string;
  opacity: number;
  width: number;
  height: number;
  left: number;
  top: number;
};

const ease = Easing.bezier(0.22, 1, 0.36, 1);

const CaptureLayer: React.FC<CaptureLayerProps> = ({
  src,
  opacity,
  width,
  height,
  left,
  top,
}) => (
  <Img
    src={staticFile(src)}
    style={{
      position: "absolute",
      width,
      height,
      left,
      top,
      opacity,
    }}
  />
);

export const RealNexasScreen: React.FC<RealNexasScreenProps> = ({
  blankCapture,
  selectedCapture,
  reviewCapture,
  mistakeCapture,
}) => {
  const frame = useCurrentFrame();

  const exerciseScale = interpolate(frame, [0, 45, 120, 180], [0.62, 0.64, 0.67, 0.71], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });
  const exerciseCenterX = interpolate(frame, [0, 180], [1260, 1320], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });
  const exerciseTop = interpolate(frame, [0, 180], [330, 270], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });
  const exerciseWidth = 3200 * exerciseScale;
  const exerciseHeight = 2000 * exerciseScale;
  const exerciseLeft = 540 - exerciseCenterX * exerciseScale;

  const detailScale = interpolate(frame, [178, 220, 269], [0.54, 0.6, 0.62], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });
  const detailCenterX = interpolate(frame, [178, 230], [1180, 1200], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });
  const detailTop = interpolate(frame, [178, 230, 269], [-10, -50, -60], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

  const blankOpacity = interpolate(frame, [101, 102], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const selectedOpacity = interpolate(frame, [101, 102, 119, 120], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const reviewOpacity = interpolate(frame, [119, 120, 179, 180], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const mistakeOpacity = interpolate(frame, [179, 180], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <>
      <CaptureLayer
        src={blankCapture}
        opacity={blankOpacity}
        width={exerciseWidth}
        height={exerciseHeight}
        left={exerciseLeft}
        top={exerciseTop}
      />
      <CaptureLayer
        src={selectedCapture}
        opacity={selectedOpacity}
        width={exerciseWidth}
        height={exerciseHeight}
        left={exerciseLeft}
        top={exerciseTop}
      />
      <CaptureLayer
        src={reviewCapture}
        opacity={reviewOpacity}
        width={exerciseWidth}
        height={exerciseHeight}
        left={exerciseLeft}
        top={exerciseTop}
      />
      <CaptureLayer
        src={mistakeCapture}
        opacity={mistakeOpacity}
        width={3200 * detailScale}
        height={2800 * detailScale}
        left={540 - detailCenterX * detailScale}
        top={detailTop}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 330,
          backgroundColor: "#FDFCF8",
          opacity: mistakeOpacity,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 1390,
          left: 0,
          width: 80,
          height: 220,
          backgroundColor: "#FDFCF8",
          opacity: mistakeOpacity,
        }}
      />
    </>
  );
};
