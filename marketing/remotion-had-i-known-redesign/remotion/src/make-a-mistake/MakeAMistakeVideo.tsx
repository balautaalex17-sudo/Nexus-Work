import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Interactive,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { SANS } from "../fonts";
import { colors } from "../theme";
import {
  BrandEndFrame,
  ChoiceFork,
  CollocationFactory,
  ConveyorTrack,
  ErrorState,
  FactoryLessonText,
  FactoryLayoutVerificationOverlay,
  LearnerCharacter,
  OfficialLogoLockup,
  PhraseModule,
  PlatformSafeAreaOverlay,
  SuccessState,
  VerbModule,
  move,
  progress,
  workshopEaseInOut,
} from "./FactoryAssets";

export type MakeAMistakeVideoProps = {
  showPlatformOverlay?: boolean;
  showLayoutGuides?: boolean;
};

const VOICE_SPLIT_FRAME = 126;
const EXPLANATION_START_FRAME = 165;

export const MakeAMistakeVideo: React.FC<MakeAMistakeVideoProps> = ({
  showPlatformOverlay = false,
  showLayoutGuides = false,
}) => {
  const frame = useCurrentFrame();

  const endProgress = progress(frame, 316, 330);
  const factoryOpacity = 1 - endProgress;
  const choiceProgress = progress(frame, 38, 151);
  const errorProgress =
    progress(frame, 174, 181) * (1 - progress(frame, 194, 204));
  const successProgress = progress(frame, 225, 238);
  const currentProgress = progress(frame, 238, 264);

  const phraseLeft = move(
    frame,
    [0, 18, 160, 176, 184, 195, 210, 230, 241],
    [80, 330, 330, 314, 306, 330, 330, 314, 314],
    workshopEaseInOut,
  );
  const phraseTop = move(
    frame,
    [0, 22, 160, 176, 195, 210, 230],
    [775, 775, 775, 650, 650, 775, 900],
    workshopEaseInOut,
  );
  const phraseRotate = move(
    frame,
    [0, 22, 175, 183, 195, 230, 241],
    [-2.4, 0, 0, -1.6, 0, -0.7, 0],
    workshopEaseInOut,
  );

  const hookOpacity = progress(frame, -5, 3) * (1 - progress(frame, 34, 43));
  const choiceOpacity = progress(frame, 34, 44) * (1 - progress(frame, 158, 168));
  const errorTextOpacity =
    progress(frame, 169, 178) * (1 - progress(frame, 201, 211));
  const successTextOpacity =
    progress(frame, 211, 221) * (1 - progress(frame, 264, 275));
  const ruleOpacity =
    progress(frame, 270, 280) * (1 - progress(frame, 312, 322));
  const labelOpacity =
    progress(frame, 281, 290) * (1 - progress(frame, 313, 322));
  const finalTextOpacity = progress(frame, 320, 332);
  const finalLogoOpacity = progress(frame, 326, 338);

  return (
    <AbsoluteFill
      name="Make a mistake collocation factory"
      style={{
        backgroundColor: colors.canvas,
        color: colors.ink,
        fontFamily: SANS,
        overflow: "hidden",
      }}
    >
      <CollocationFactory frame={frame} endProgress={endProgress}>
        <OfficialLogoLockup
          left={130}
          top={220}
          large
          opacity={factoryOpacity}
        />

        <FactoryLessonText
          name="Immediate collocation quiz"
          top={331}
          opacity={hookOpacity}
          size={74}
        >
          Which one fits?
        </FactoryLessonText>
        <FactoryLessonText
          name="Viewer choice prompt"
          top={335}
          opacity={choiceOpacity}
          size={70}
        >
          DO or MAKE?
        </FactoryLessonText>
        <FactoryLessonText
          name="Controlled incorrect answer"
          top={339}
          opacity={errorTextOpacity}
          size={69}
        >
          Not <span style={{ color: colors.red }}>&ldquo;do&rdquo;</span>.
        </FactoryLessonText>
        <FactoryLessonText
          name="Correct collocation reveal"
          top={334}
          opacity={successTextOpacity}
          size={69}
        >
          <span style={{ color: colors.green }}>Make</span> a mistake.
        </FactoryLessonText>
        <FactoryLessonText
          name="Collocation micro explanation"
          top={326}
          opacity={ruleOpacity}
          size={64}
        >
          Words have partners.
        </FactoryLessonText>
        <Interactive.Div
          name="Secondary collocation label"
          style={{
            position: "absolute",
            left: 414,
            top: 414,
            height: 64,
            padding: "0 24px",
            borderRadius: 16,
            border: `3px solid ${colors.clay}`,
            backgroundColor: "rgba(255,254,250,0.88)",
            color: colors.clay,
            display: "flex",
            alignItems: "center",
            fontFamily: SANS,
            fontSize: 44,
            fontWeight: 800,
            letterSpacing: -0.2,
            opacity: labelOpacity,
            zIndex: 54,
          }}
        >
          collocation
        </Interactive.Div>

        <Interactive.Div
          name="Continuous factory mechanism"
          style={{
            position: "absolute",
            inset: 0,
            opacity: factoryOpacity,
            translate: "140px 0px",
            scale: move(
              frame,
              [0, 44, 316],
              [1.08, 1.1, 1.1],
              workshopEaseInOut,
            ),
            transformOrigin: "450px 840px",
          }}
        >
          <ConveyorTrack
            frame={frame}
            opacity={progress(frame, 0, 10)}
            choiceProgress={choiceProgress}
            errorProgress={errorProgress}
            successProgress={successProgress}
          />
          <ChoiceFork
            frame={frame}
            opacity={choiceOpacity}
            decisionProgress={choiceProgress}
          />
          <VerbModule
            label="DO"
            left={114}
            top={650}
            appear={progress(frame, -7, 1)}
            error={errorProgress}
            success={0}
            dimmed={progress(frame, 205, 224)}
          />
          <VerbModule
            label="MAKE"
            left={114}
            top={900}
            appear={progress(frame, -5, 3)}
            error={0}
            success={successProgress}
            dimmed={0}
          />
          <PhraseModule
            left={phraseLeft}
            top={phraseTop}
            appear={progress(frame, -6, 2)}
            error={errorProgress}
            success={successProgress}
            current={currentProgress}
            rotate={phraseRotate}
          />
          <ErrorState opacity={errorProgress} />
          <SuccessState
            progressValue={currentProgress}
            opacity={successProgress}
          />
          <LearnerCharacter
            frame={frame}
            opacity={progress(frame, 2, 14)}
            endProgress={endProgress}
          />
        </Interactive.Div>
      </CollocationFactory>

      <BrandEndFrame
        opacity={endProgress}
        textOpacity={finalTextOpacity}
        logoOpacity={finalLogoOpacity}
      />

      <Audio
        name="Restrained collocation factory sound design"
        src={staticFile("audio/collocation-factory-sound-design.wav")}
        volume={0.34}
      />

      <Sequence
        name="Anaya question and viewer decision"
        durationInFrames={VOICE_SPLIT_FRAME}
        layout="none"
      >
        <Audio
          name="Anaya asks which collocation fits"
          src={staticFile("audio/collocation-anaya-voiceover.mp3")}
          trimAfter={VOICE_SPLIT_FRAME}
          volume={1.9}
        />
      </Sequence>
      <Sequence
        name="Anaya correction and takeaway"
        from={EXPLANATION_START_FRAME}
        durationInFrames={213}
        layout="none"
      >
        <Audio
          name="Anaya explains the correct collocation"
          src={staticFile("audio/collocation-anaya-voiceover.mp3")}
          trimBefore={VOICE_SPLIT_FRAME}
          volume={1.9}
        />
      </Sequence>

      <PlatformSafeAreaOverlay show={showPlatformOverlay} />
      {showLayoutGuides ? (
        <FactoryLayoutVerificationOverlay
          endProgress={endProgress}
          factoryOpacity={factoryOpacity}
        />
      ) : null}
    </AbsoluteFill>
  );
};
