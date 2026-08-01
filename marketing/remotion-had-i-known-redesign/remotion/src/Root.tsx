import "./index.css";
import { Composition } from "remotion";
import { HadIKnownVideo } from "./HadIKnownVideo";
import { grammarShortSchema, hadIKnownDefaults } from "./videoData";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="HadIKnownTikTokViral"
      component={HadIKnownVideo}
      durationInFrames={441}
      fps={30}
      width={1080}
      height={1920}
      schema={grammarShortSchema}
      defaultProps={{
        level: hadIKnownDefaults.level,
        hook: hadIKnownDefaults.hook,
        questionLead: hadIKnownDefaults.questionLead,
        questionTail: hadIKnownDefaults.questionTail,
        options: hadIKnownDefaults.options,
        studentPick: hadIKnownDefaults.studentPick,
        correctPick: hadIKnownDefaults.correctPick,
        invertedClause: hadIKnownDefaults.invertedClause,
        expandedClause: hadIKnownDefaults.expandedClause,
        resultFormula: hadIKnownDefaults.resultFormula,
        analysis: hadIKnownDefaults.analysis,
        weakSkill: hadIKnownDefaults.weakSkill,
        nextPracticeCount: hadIKnownDefaults.nextPracticeCount,
      }}
    />
  );
};
