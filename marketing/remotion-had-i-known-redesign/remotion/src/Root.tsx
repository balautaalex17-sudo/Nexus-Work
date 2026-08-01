import "./index.css";
import { Composition } from "remotion";
import { HadIKnownVideo } from "./HadIKnownVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="HadIKnownTikTokRedesign"
      component={HadIKnownVideo}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
