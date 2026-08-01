import "./index.css";
import { Composition } from "remotion";
import { HadIKnownVideo } from "./HadIKnownVideo";
import { grammarShortSchema, hadIKnownDefaults } from "./videoData";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="HadIKnownNexasProduct"
      component={HadIKnownVideo}
      durationInFrames={450}
      fps={30}
      width={1080}
      height={1920}
      schema={grammarShortSchema}
      defaultProps={{
        level: hadIKnownDefaults.level,
        hookLead: hadIKnownDefaults.hookLead,
        hookPayoff: hadIKnownDefaults.hookPayoff,
        question: hadIKnownDefaults.question,
        options: hadIKnownDefaults.options,
        studentPick: hadIKnownDefaults.studentPick,
        correctPick: hadIKnownDefaults.correctPick,
        mistake: hadIKnownDefaults.mistake,
        weakSkill: hadIKnownDefaults.weakSkill,
        pattern: hadIKnownDefaults.pattern,
        explanation: hadIKnownDefaults.explanation,
        recommendation: hadIKnownDefaults.recommendation,
      }}
    />
  );
};
