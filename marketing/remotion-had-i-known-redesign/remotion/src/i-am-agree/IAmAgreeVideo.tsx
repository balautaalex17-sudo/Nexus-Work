import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Interactive,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { SANS, SERIF } from "../fonts";
import { colors } from "../theme";
import {
  GuideCharacter,
  LessonText,
  move,
  OfficialLogoLockup,
  PlatformReviewOverlay,
  progress,
  Scanner,
  SentenceModule,
  SentenceTrack,
  StateSlot,
  WorkshopBackdrop,
  workshopEaseInOut,
} from "./WorkshopAssets";

export type IAmAgreeVideoProps = {
  showPlatformOverlay?: boolean;
};

const voiceoverSections = [
  { name: "Looks correct voiceover", from: 0, trimBefore: 3, trimAfter: 24 },
  { name: "Agree is a verb voiceover", from: 36, trimBefore: 28, trimAfter: 61 },
  { name: "Remove am voiceover", from: 96, trimBefore: 60, trimAfter: 103 },
] as const;

export const IAmAgreeVideo: React.FC<IAmAgreeVideoProps> = ({ showPlatformOverlay = false }) => {
  const frame = useCurrentFrame();

  const endProgress = progress(frame, 243, 254);
  const workshopOpacity = 1 - endProgress;
  const slotOpen = progress(frame, 43, 53) * (1 - progress(frame, 103, 126));
  const rejected = progress(frame, 61, 68) * (1 - progress(frame, 82, 90));
  const scannerActive = progress(frame, 36, 42) * (1 - progress(frame, 79, 90));
  const scannerStopped = progress(frame, 59, 66) * (1 - progress(frame, 82, 90));
  const correction = progress(frame, 186, 203);

  const iTop = move(frame, [0, 9], [545, 650], workshopEaseInOut);
  const amLeft = move(frame, [0, 4, 14, 97, 130], [258, 258, 258, 258, 132], workshopEaseInOut);
  const amTop = move(frame, [0, 4, 14, 97, 130], [520, 520, 650, 650, 1032], workshopEaseInOut);
  const agreeLeft = move(
    frame,
    [0, 8, 22, 52, 68, 119, 153],
    [454, 454, 454, 454, 382, 382, 300],
    workshopEaseInOut,
  );
  const agreeTop = move(
    frame,
    [0, 8, 22, 52, 68, 119, 153],
    [500, 500, 650, 650, 760, 760, 650],
    workshopEaseInOut,
  );
  const agreeVerbTab = progress(frame, 58, 69) * (1 - progress(frame, 176, 188));

  const hookOpacity = progress(frame, 0, 8) * (1 - progress(frame, 30, 38));
  const problemOpacity = progress(frame, 38, 46) * (1 - progress(frame, 84, 92));
  const explanationOpacity = progress(frame, 94, 103) * (1 - progress(frame, 151, 162));
  const reinforcementOpacity = progress(frame, 132, 142) * (1 - progress(frame, 177, 187));
  const correctOpacity = progress(frame, 188, 198) * (1 - progress(frame, 236, 244));
  const finalTextOpacity = progress(frame, 245, 254);
  const finalLogoOpacity = progress(frame, 250, 258);

  return (
    <AbsoluteFill
      name="Why I am agree is incorrect"
      style={{
        backgroundColor: colors.canvas,
        color: colors.ink,
        fontFamily: SANS,
        overflow: "hidden",
      }}
    >
      <WorkshopBackdrop frame={frame} endProgress={endProgress} />

      <OfficialLogoLockup left={96} top={220} opacity={1 - endProgress} />

      <LessonText name="Immediate grammar hook" top={334} opacity={hookOpacity} size={74}>
        Looks correct?
      </LessonText>

      <LessonText name="Structural problem statement" top={332} opacity={problemOpacity} size={63}>
        But <span style={{ color: colors.red }}>“agree”</span> is a verb.
      </LessonText>

      <LessonText name="Remove am explanation" top={326} opacity={explanationOpacity} size={71}>
        No <span style={{ color: colors.red }}>“am”</span> needed.
      </LessonText>
      <LessonText
        name="Verb rule reinforcement"
        top={411}
        opacity={reinforcementOpacity}
        size={34}
        color={colors.inkSoft}
        supporting
      >
        Agree is already the verb.
      </LessonText>

      <Interactive.Div
        name="Restrained correct-state label"
        style={{
          position: "absolute",
          left: 96,
          top: 346,
          height: 64,
          padding: "0 28px",
          borderRadius: 999,
          border: `3px solid ${colors.green}`,
          backgroundColor: "#EDF1E9",
          color: colors.green,
          display: "flex",
          alignItems: "center",
          gap: 13,
          fontFamily: SANS,
          fontSize: 30,
          fontWeight: 900,
          opacity: correctOpacity,
          zIndex: 55,
        }}
      >
        <span
          style={{
            width: 26,
            height: 26,
            borderRadius: "50%",
            backgroundColor: colors.green,
            color: colors.white,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
          }}
        >
          ✓
        </span>
        Correct
      </Interactive.Div>

      <Interactive.Div
        name="Sentence workshop stage"
        style={{
          position: "absolute",
          inset: 0,
          opacity: workshopOpacity,
          scale: move(frame, [0, 36, 243], [0.985, 1.008, 1.008], workshopEaseInOut),
          transformOrigin: "450px 820px",
        }}
      >
        <Scanner frame={frame} active={scannerActive} stopped={scannerStopped} opacity={progress(frame, 34, 41)} />
        <StateSlot frame={frame} open={slotOpen} rejected={rejected} opacity={slotOpen} />
        <SentenceTrack frame={frame} success={correction} opacity={progress(frame, 3, 13)} />

        <SentenceModule
          label="I"
          left={130}
          top={iTop}
          width={112}
          appear={progress(frame, 0, 8)}
          scale={0.98 + progress(frame, 0, 8) * 0.02}
        />
        <SentenceModule
          label="AM"
          left={amLeft}
          top={amTop}
          width={176}
          appear={progress(frame, 4, 14)}
          dimmed={progress(frame, 98, 130)}
          rotate={move(frame, [98, 130], [0, -7], workshopEaseInOut)}
          scale={1 - progress(frame, 98, 130) * 0.26}
        />
        <SentenceModule
          label="AGREE"
          left={agreeLeft}
          top={agreeTop}
          width={286}
          appear={progress(frame, 8, 22)}
          rejected={rejected}
          showVerbTab={agreeVerbTab}
          rotate={move(frame, [61, 68, 82, 90, 186, 199], [0, -1.5, -1.5, 0, 0, 0], workshopEaseInOut)}
          scale={1 - rejected * 0.025 + correction * 0.015}
        />

        <Interactive.Div
          name="AM return rack"
          style={{
            position: "absolute",
            left: 102,
            top: 1162,
            width: 248,
            height: 84,
            borderRadius: 22,
            border: `3px dashed ${colors.line}`,
            backgroundColor: "rgba(255,254,250,0.64)",
            color: colors.inkSoft,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: SANS,
            fontSize: 18,
            fontWeight: 900,
            letterSpacing: 2.1,
            opacity: progress(frame, 105, 127),
          }}
        >
          EXTRA MODULE
        </Interactive.Div>

        <Interactive.Div
          name="Sentence lock current"
          style={{
            position: "absolute",
            left: 152,
            top: 804,
            width: 510,
            height: 10,
            borderRadius: 999,
            backgroundColor: colors.green,
            boxShadow: "0 0 24px rgba(93,112,82,0.48)",
            transformOrigin: "left center",
            scale: `${correction} 1`,
            opacity: correction,
            zIndex: 31,
          }}
        />

        <GuideCharacter frame={frame} opacity={progress(frame, 2, 16)} endProgress={endProgress} />
      </Interactive.Div>

      <Interactive.Div
        name="Simplified branded end composition"
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(253, 252, 248, 0.84)",
          opacity: endProgress,
          zIndex: 58,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 120,
            top: 396,
            width: 680,
            textAlign: "center",
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 92,
            lineHeight: 1,
            fontWeight: 700,
            letterSpacing: -3.8,
            opacity: finalTextOpacity,
            translate: `0px ${(1 - finalTextOpacity) * 16}px`,
          }}
        >
          I agree. <span style={{ color: colors.green }}>✓</span>
        </div>
        <div
          style={{
            position: "absolute",
            left: 155,
            top: 556,
            width: 610,
            textAlign: "center",
            color: colors.inkSoft,
            fontFamily: SANS,
            fontSize: 39,
            lineHeight: 1.2,
            fontWeight: 800,
            letterSpacing: -0.8,
            opacity: finalTextOpacity,
          }}
        >
          Learn the rule behind the answer.
        </div>
        <div
          style={{
            position: "absolute",
            left: 174,
            top: 704,
            width: 570,
            height: 28,
            borderRadius: 12,
            border: `3px solid ${colors.ink}`,
            backgroundColor: colors.muted,
            opacity: finalTextOpacity,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 17,
              right: 17,
              top: 8,
              height: 6,
              borderRadius: 999,
              backgroundColor: colors.green,
              boxShadow: "0 0 18px rgba(93,112,82,0.38)",
            }}
          />
        </div>
        <OfficialLogoLockup left={247} top={830} prominent opacity={finalLogoOpacity} />
        <GuideCharacter frame={221} opacity={finalLogoOpacity} endProgress={0} />
        <div
          style={{
            position: "absolute",
            left: 788,
            top: 1060,
            width: 360,
            height: 360,
            borderRadius: "50%",
            border: `2px solid ${colors.line}`,
            opacity: 0.28,
            rotate: `${move(frame, [243, 290], [0, 8], workshopEaseInOut)}deg`,
          }}
        />
      </Interactive.Div>

      <Audio
        name="Designed sentence-workshop sound effects"
        src={staticFile("audio/i-am-agree-sound-design.wav")}
        volume={0.72}
      />
      {voiceoverSections.map(({ name, from, trimBefore, trimAfter }) => (
        <Sequence key={name} name={name} from={from} layout="none">
          <Audio
            src={staticFile("audio/i-am-agree-eliza-voiceover.mp3")}
            trimBefore={trimBefore}
            trimAfter={trimAfter}
            volume={1.6}
          />
        </Sequence>
      ))}

      {showPlatformOverlay ? <PlatformReviewOverlay /> : null}
    </AbsoluteFill>
  );
};
