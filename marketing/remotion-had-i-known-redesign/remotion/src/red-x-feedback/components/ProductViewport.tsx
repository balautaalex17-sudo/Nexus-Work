import {
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

export type ProductCamera = {
  focusX: number;
  focusY: number;
  scale: number;
};

export type ProductViewportBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type ProductViewportProps = {
  name: string;
  src: string;
  sourceWidth: number;
  sourceHeight: number;
  viewport: ProductViewportBox;
  startCamera: ProductCamera;
  endCamera: ProductCamera;
  durationInFrames: number;
  borderColor?: string;
};

export const ProductViewport: React.FC<ProductViewportProps> = ({
  name,
  src,
  sourceWidth,
  sourceHeight,
  viewport,
  startCamera,
  endCamera,
  durationInFrames,
  borderColor = "rgba(222, 216, 207, 0.92)",
}) => {
  const frame = useCurrentFrame();
  const endFrame = Math.max(1, durationInFrames - 1);
  const scale = interpolate(
    frame,
    [0, endFrame],
    [startCamera.scale, endCamera.scale],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    },
  );
  const focusX = interpolate(
    frame,
    [0, endFrame],
    [startCamera.focusX, endCamera.focusX],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    },
  );
  const focusY = interpolate(
    frame,
    [0, endFrame],
    [startCamera.focusY, endCamera.focusY],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    },
  );

  return (
    <div
      style={{
        position: "absolute",
        left: viewport.left,
        top: viewport.top,
        width: viewport.width,
        height: viewport.height,
        overflow: "hidden",
        border: `1px solid ${borderColor}`,
        borderRadius: 34,
        backgroundColor: "#FFFEFA",
        boxShadow:
          "0 24px 72px rgba(44, 44, 36, 0.13), 0 2px 10px rgba(44, 44, 36, 0.06)",
      }}
    >
      <Img
        name={name}
        src={staticFile(src)}
        style={{
          position: "absolute",
          width: sourceWidth * scale,
          height: sourceHeight * scale,
          maxWidth: "none",
          left: viewport.width / 2 - focusX * scale,
          top: viewport.height / 2 - focusY * scale,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 33,
          boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.55)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
