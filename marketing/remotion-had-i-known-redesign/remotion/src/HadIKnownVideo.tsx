import { AbsoluteFill } from "remotion";
import { AudioDesign } from "./components/AudioDesign";
import { CaptionTrack } from "./components/Captions";
import { GrammarCard } from "./components/GrammarCard";
import { HookText } from "./components/HookText";
import { MistakeReveal } from "./components/MistakeReveal";
import { NexasInsight } from "./components/NexasInsight";
import { ProductFrame } from "./components/ProductFrame";
import { ProgressLoop } from "./components/ProgressLoop";
import { colors } from "./theme";
import type { GrammarShortProps } from "./videoData";

export const HadIKnownVideo: React.FC<GrammarShortProps> = (props) => (
  <AbsoluteFill style={{ backgroundColor: colors.canvas, overflow: "hidden" }}>
    <ProductFrame>
      <GrammarCard
        question={props.question}
        options={props.options}
        studentPick={props.studentPick}
        correctPick={props.correctPick}
      />
      <MistakeReveal mistake={props.mistake} />
      <NexasInsight
        weakSkill={props.weakSkill}
        pattern={props.pattern}
        explanation={props.explanation}
        recommendation={props.recommendation}
      />
      <ProgressLoop recommendation={props.recommendation} />
    </ProductFrame>
    <HookText
      level={props.level}
      lead={props.hookLead}
      payoff={props.hookPayoff}
    />
    <CaptionTrack />
    <AudioDesign />
  </AbsoluteFill>
);
