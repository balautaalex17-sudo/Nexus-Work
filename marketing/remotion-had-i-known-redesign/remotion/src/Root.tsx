import "./index.css";
import { Composition, Still } from "remotion";
import { HadIKnownVideo } from "./HadIKnownVideo";
import { grammarShortSchema, hadIKnownDefaults } from "./videoData";
import { WhyForgetWordsVideo } from "./why-forget-words/WhyForgetWordsVideo";
import { IAmAgreeVideo } from "./i-am-agree/IAmAgreeVideo";
import { OnlyThenVideo } from "./only-then/OnlyThenVideo";
import { OnlyThenCover } from "./only-then/OnlyThenCover";
import { MakeAMistakeVideo } from "./make-a-mistake/MakeAMistakeVideo";
import { ThirdConditionalVideo } from "./third-conditional/ThirdConditionalVideo";
import {
  EditorialWritingUpgradeThumbnail,
  EditorialWritingUpgradeVideo,
} from "./editorial-writing-upgrade/EditorialWritingUpgradeVideo";
import { editorialWritingUpgradeSchema } from "./editorial-writing-upgrade/content";
import {
  ConnectedSpeechThumbnail,
  ConnectedSpeechVideo,
} from "./connected-speech/ConnectedSpeechVideo";
import { connectedSpeechSchema } from "./connected-speech/content";
import { RecognitionRecallVideo } from "./recognition-recall/RecognitionRecallVideo";
import { RecognitionRecallThumbnail } from "./recognition-recall/RecognitionRecallThumbnail";
import {
  recognitionRecallSchema,
  recognitionRecallTotalFrames,
} from "./recognition-recall/content";
import { RedXFeedbackVideo } from "./red-x-feedback/RedXFeedbackVideo";
import { RedXFeedbackThumbnail } from "./red-x-feedback/RedXFeedbackThumbnail";
import {
  redXFeedbackSchema,
  redXFeedbackTotalFrames,
} from "./red-x-feedback/content";
import { EconomicEconomicalVideo } from "./economic-economical/EconomicEconomicalVideo";
import { EconomicEconomicalThumbnail } from "./economic-economical/EconomicEconomicalThumbnail";
import {
  confusingWordContrastSchema,
  confusingWordTotalFrames,
} from "./economic-economical/content";
import { NeedntHaveVideo } from "./neednt-have/NeedntHaveVideo";
import { NeedntHaveThumbnail } from "./neednt-have/NeedntHaveThumbnail";
import {
  needntHaveDefaults,
  needntHaveSchema,
  needntHaveTotalFrames,
} from "./neednt-have/content";
import { AdvancedEnglishCarousel } from "./advanced-english-carousel/AdvancedEnglishCarousel";

export const RemotionRoot: React.FC = () => (
  <>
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
    <Composition
      id="WhyYouForgetEnglishWords"
      component={WhyForgetWordsVideo}
      durationInFrames={298}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="WhyIAmAgreeIsWrong"
      component={IAmAgreeVideo}
      durationInFrames={291}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false }}
    />
    <Composition
      id="WhyIAmAgreeIsWrongPlatformReview"
      component={IAmAgreeVideo}
      durationInFrames={291}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: true }}
    />
    <Composition
      id="OnlyThenInversion"
      component={OnlyThenVideo}
      durationInFrames={293}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false }}
    />
    <Still
      id="OnlyThenInversionCover"
      component={OnlyThenCover}
      width={1080}
      height={1920}
    />
    <Composition
      id="OnlyThenInversionPlatformReview"
      component={OnlyThenVideo}
      durationInFrames={293}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: true }}
    />
    <Composition
      id="OnlyThenInversionLayoutReview"
      component={OnlyThenVideo}
      durationInFrames={293}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false, showLayoutGuides: true }}
    />
    <Composition
      id="MakeAMistakeCollocation"
      component={MakeAMistakeVideo}
      durationInFrames={405}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false, showLayoutGuides: false }}
    />
    <Composition
      id="MakeAMistakeCollocationPlatformReview"
      component={MakeAMistakeVideo}
      durationInFrames={405}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: true, showLayoutGuides: false }}
    />
    <Composition
      id="MakeAMistakeCollocationLayoutReview"
      component={MakeAMistakeVideo}
      durationInFrames={405}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showPlatformOverlay: false, showLayoutGuides: true }}
    />
    <Composition
      id="NexasThirdConditionalTimeline"
      component={ThirdConditionalVideo}
      durationInFrames={432}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showSafeArea: false }}
    />
    <Composition
      id="NexasThirdConditionalTimelineSafeArea"
      component={ThirdConditionalVideo}
      durationInFrames={432}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ showSafeArea: true }}
    />
    <Composition
      id="NexasEditorialWritingUpgrade"
      component={EditorialWritingUpgradeVideo}
      durationInFrames={336}
      fps={30}
      width={1080}
      height={1920}
      schema={editorialWritingUpgradeSchema}
      defaultProps={{
        filler: "I think",
        subject: "pollution",
        weakVerb: "is",
        article: "a",
        vagueModifier: "very big",
        noun: "problem",
        preciseVerb: "poses",
        preciseModifier: "serious",
        showSafeArea: false,
      }}
    />
    <Composition
      id="NexasEditorialWritingUpgradeSafeArea"
      component={EditorialWritingUpgradeVideo}
      durationInFrames={336}
      fps={30}
      width={1080}
      height={1920}
      schema={editorialWritingUpgradeSchema}
      defaultProps={{
        filler: "I think",
        subject: "pollution",
        weakVerb: "is",
        article: "a",
        vagueModifier: "very big",
        noun: "problem",
        preciseVerb: "poses",
        preciseModifier: "serious",
        showSafeArea: true,
      }}
    />
    <Still
      id="NexasEditorialWritingUpgradeThumbnail"
      component={EditorialWritingUpgradeThumbnail}
      width={1080}
      height={1920}
    />
    <Composition
      id="NexasConnectedSpeechChallenge"
      component={ConnectedSpeechVideo}
      durationInFrames={450}
      fps={30}
      width={1080}
      height={1920}
      schema={connectedSpeechSchema}
      defaultProps={{
        writtenSentence: "I should have told you earlier.",
        spokenSentence: "I should’ve told you earlier.",
        optionALead: "I ",
        optionAFocus: "should tell",
        optionATail: " you earlier.",
        optionBLead: "I ",
        optionBFocus: "should have told",
        optionBTail: " you earlier.",
        fragments: ["I", "compressed", "told", "you", "earlier"],
        grammarFirst: "SHOULD",
        grammarSecond: "HAVE",
        contraction: "SHOULD’VE",
        followingWord: "TOLD",
        fullAudioFile: "audio/connected-speech-jessica-full.mp3",
        targetAudioFile: "audio/connected-speech-jessica-target.wav",
        voiceoverAudioFiles: {
          listen: "audio/connected-speech-jessica-vo-listen.mp3",
          choice: "audio/connected-speech-jessica-vo-choice.mp3",
          decode: "audio/connected-speech-jessica-vo-decode.mp3",
          explanation: "audio/connected-speech-jessica-vo-explanation.mp3",
        },
        showSafeArea: false,
      }}
    />
    <Composition
      id="NexasConnectedSpeechChallengeSafeArea"
      component={ConnectedSpeechVideo}
      durationInFrames={450}
      fps={30}
      width={1080}
      height={1920}
      schema={connectedSpeechSchema}
      defaultProps={{
        writtenSentence: "I should have told you earlier.",
        spokenSentence: "I should’ve told you earlier.",
        optionALead: "I ",
        optionAFocus: "should tell",
        optionATail: " you earlier.",
        optionBLead: "I ",
        optionBFocus: "should have told",
        optionBTail: " you earlier.",
        fragments: ["I", "compressed", "told", "you", "earlier"],
        grammarFirst: "SHOULD",
        grammarSecond: "HAVE",
        contraction: "SHOULD’VE",
        followingWord: "TOLD",
        fullAudioFile: "audio/connected-speech-jessica-full.mp3",
        targetAudioFile: "audio/connected-speech-jessica-target.wav",
        voiceoverAudioFiles: {
          listen: "audio/connected-speech-jessica-vo-listen.mp3",
          choice: "audio/connected-speech-jessica-vo-choice.mp3",
          decode: "audio/connected-speech-jessica-vo-decode.mp3",
          explanation: "audio/connected-speech-jessica-vo-explanation.mp3",
        },
        showSafeArea: true,
      }}
    />
    <Still
      id="NexasConnectedSpeechChallengeThumbnail"
      component={ConnectedSpeechThumbnail}
      width={1080}
      height={1920}
    />
    <Composition
      id="NexasRecognitionRecallArchive"
      component={RecognitionRecallVideo}
      durationInFrames={recognitionRecallTotalFrames}
      fps={30}
      width={1080}
      height={1920}
      schema={recognitionRecallSchema}
      defaultProps={{
        word: "EQUIVOCAL",
        definition: "unclear or open to more than one interpretation",
        primarySentenceLead: "Her response was deliberately",
        secondarySentenceLead: "The spokesperson gave an",
        secondaryCollocation: "equivocal answer",
        retrievalCues: [
          "unclear",
          "avoiding a definite answer",
          "equivocal response",
        ],
        showSafeArea: false,
      }}
    />
    <Composition
      id="NexasRecognitionRecallArchiveSafeArea"
      component={RecognitionRecallVideo}
      durationInFrames={recognitionRecallTotalFrames}
      fps={30}
      width={1080}
      height={1920}
      schema={recognitionRecallSchema}
      defaultProps={{
        word: "EQUIVOCAL",
        definition: "unclear or open to more than one interpretation",
        primarySentenceLead: "Her response was deliberately",
        secondarySentenceLead: "The spokesperson gave an",
        secondaryCollocation: "equivocal answer",
        retrievalCues: [
          "unclear",
          "avoiding a definite answer",
          "equivocal response",
        ],
        showSafeArea: true,
      }}
    />
    <Still
      id="NexasRecognitionRecallThumbnail"
      component={RecognitionRecallThumbnail}
      width={1080}
      height={1920}
      defaultProps={{ word: "EQUIVOCAL" }}
    />
    <Composition
      id="NexasRedXFeedback"
      component={RedXFeedbackVideo}
      durationInFrames={redXFeedbackTotalFrames}
      fps={30}
      width={1080}
      height={1920}
      schema={redXFeedbackSchema}
      defaultProps={{
        wrongAnswer: "matched",
        correctAnswer: "replaced",
        patternLabel: "Collocations",
        nextSkillLabel: "Lexical collocation / Synonyms",
        showSafeArea: false,
      }}
    />
    <Composition
      id="NexasRedXFeedbackSafeArea"
      component={RedXFeedbackVideo}
      durationInFrames={redXFeedbackTotalFrames}
      fps={30}
      width={1080}
      height={1920}
      schema={redXFeedbackSchema}
      defaultProps={{
        wrongAnswer: "matched",
        correctAnswer: "replaced",
        patternLabel: "Collocations",
        nextSkillLabel: "Lexical collocation / Synonyms",
        showSafeArea: true,
      }}
    />
    <Still
      id="NexasRedXFeedbackThumbnail"
      component={RedXFeedbackThumbnail}
      width={1080}
      height={1920}
      schema={redXFeedbackSchema}
      defaultProps={{
        wrongAnswer: "matched",
        correctAnswer: "replaced",
        patternLabel: "Collocations",
        nextSkillLabel: "Lexical collocation / Synonyms",
        showSafeArea: false,
      }}
    />
    <Composition
      id="NexasEconomicEconomicalContrast"
      component={EconomicEconomicalVideo}
      durationInFrames={confusingWordTotalFrames}
      fps={30}
      width={1080}
      height={1920}
      schema={confusingWordContrastSchema}
      defaultProps={{
        firstWord: "ECONOMIC",
        secondWord: "ECONOMICAL",
        sharedStem: "ECONOMIC",
        contrastingEnding: "AL",
        firstDefinition: "related to the economy",
        secondDefinition: "not wasteful",
        secondDetail: "cheaper or more efficient to use",
        firstSentenceLead: "The country faces serious",
        firstSentenceTail: "problems.",
        secondSentenceLead: "This car is",
        secondSentenceTail: "to run.",
        firstMeaningLabel: "related to the economy",
        secondMeaningLabel: "uses fewer resources",
        voiceoverFile: "audio/economic-economical-jessica-voiceover.wav",
        showSafeArea: false,
      }}
    />
    <Composition
      id="NexasEconomicEconomicalContrastSafeArea"
      component={EconomicEconomicalVideo}
      durationInFrames={confusingWordTotalFrames}
      fps={30}
      width={1080}
      height={1920}
      schema={confusingWordContrastSchema}
      defaultProps={{
        firstWord: "ECONOMIC",
        secondWord: "ECONOMICAL",
        sharedStem: "ECONOMIC",
        contrastingEnding: "AL",
        firstDefinition: "related to the economy",
        secondDefinition: "not wasteful",
        secondDetail: "cheaper or more efficient to use",
        firstSentenceLead: "The country faces serious",
        firstSentenceTail: "problems.",
        secondSentenceLead: "This car is",
        secondSentenceTail: "to run.",
        firstMeaningLabel: "related to the economy",
        secondMeaningLabel: "uses fewer resources",
        voiceoverFile: "audio/economic-economical-jessica-voiceover.wav",
        showSafeArea: true,
      }}
    />
    <Still
      id="NexasEconomicEconomicalThumbnail"
      component={EconomicEconomicalThumbnail}
      width={1080}
      height={1920}
      schema={confusingWordContrastSchema}
      defaultProps={{
        firstWord: "ECONOMIC",
        secondWord: "ECONOMICAL",
        sharedStem: "ECONOMIC",
        contrastingEnding: "AL",
        firstDefinition: "related to the economy",
        secondDefinition: "not wasteful",
        secondDetail: "cheaper or more efficient to use",
        firstSentenceLead: "The country faces serious",
        firstSentenceTail: "problems.",
        secondSentenceLead: "This car is",
        secondSentenceTail: "to run.",
        firstMeaningLabel: "related to the economy",
        secondMeaningLabel: "uses fewer resources",
        voiceoverFile: "audio/economic-economical-jessica-voiceover.wav",
        showSafeArea: false,
      }}
    />
    <Composition
      id="NexasNeedntHaveMeaningContrast"
      component={NeedntHaveVideo}
      durationInFrames={needntHaveTotalFrames}
      fps={30}
      width={1080}
      height={1920}
      schema={needntHaveSchema}
      defaultProps={needntHaveDefaults}
    />
    <Composition
      id="NexasNeedntHaveMeaningContrastSafeArea"
      component={NeedntHaveVideo}
      durationInFrames={needntHaveTotalFrames}
      fps={30}
      width={1080}
      height={1920}
      schema={needntHaveSchema}
      defaultProps={{ ...needntHaveDefaults, showSafeArea: true }}
    />
    <Still
      id="NexasNeedntHaveMeaningContrastThumbnail"
      component={NeedntHaveThumbnail}
      width={1080}
      height={1920}
    />
    <Still
      id="NexasAdvancedEnglishCarousel07Cover"
      component={AdvancedEnglishCarousel}
      width={1080}
      height={1080}
      defaultProps={{ slide: 1 }}
    />
    <Still
      id="NexasAdvancedEnglishCarousel07Question1"
      component={AdvancedEnglishCarousel}
      width={1080}
      height={1080}
      defaultProps={{ slide: 2 }}
    />
    <Still
      id="NexasAdvancedEnglishCarousel07Question2"
      component={AdvancedEnglishCarousel}
      width={1080}
      height={1080}
      defaultProps={{ slide: 3 }}
    />
    <Still
      id="NexasAdvancedEnglishCarousel07Question3"
      component={AdvancedEnglishCarousel}
      width={1080}
      height={1080}
      defaultProps={{ slide: 4 }}
    />
    <Still
      id="NexasAdvancedEnglishCarousel07Answers"
      component={AdvancedEnglishCarousel}
      width={1080}
      height={1080}
      defaultProps={{ slide: 5 }}
    />
    <Still
      id="NexasAdvancedEnglishCarousel07Score"
      component={AdvancedEnglishCarousel}
      width={1080}
      height={1080}
      defaultProps={{ slide: 6 }}
    />
  </>
);
