import "./index.css";
import { Composition } from "remotion";
import { HadIKnownVideo } from "./HadIKnownVideo";
import { grammarShortSchema, hadIKnownDefaults } from "./videoData";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="HadIKnownNexasProduct"
    component={HadIKnownVideo}
    durationInFrames={270}
    fps={30}
    width={1080}
    height={1920}
    schema={grammarShortSchema}
    defaultProps={hadIKnownDefaults}
  />
);
