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
  LessonText,
  move,
  OfficialLogoLockup,
  PlatformReviewOverlay,
  progress,
  SentenceTrack,
  WorkshopBackdrop,
  workshopEase,
  workshopEaseInOut,
} from "../i-am-agree/WorkshopAssets";

export type OnlyThenVideoProps = {
  showPlatformOverlay?: boolean;
  showLayoutGuides?: boolean;
};

const CANVAS_CENTER_X = 540;
const SENTENCE_OPTICAL_CENTER_X = 526;
const SENTENCE_GAP = 22;
const OPENER_WIDTH = 230;
const AUXILIARY_WIDTH = 108;
const SUBJECT_WIDTH = 76;
const VERB_WIDTH = 264;

const correctedOpenerLeft =
  SENTENCE_OPTICAL_CENTER_X -
  (OPENER_WIDTH +
    AUXILIARY_WIDTH +
    SUBJECT_WIDTH +
    VERB_WIDTH +
    SENTENCE_GAP * 3) /
    2;
const correctedAuxiliaryLeft =
  correctedOpenerLeft + OPENER_WIDTH + SENTENCE_GAP;
const correctedSubjectLeft =
  correctedAuxiliaryLeft + AUXILIARY_WIDTH + SENTENCE_GAP;
const correctedVerbLeft = correctedSubjectLeft + SUBJECT_WIDTH + SENTENCE_GAP;

const originalOpenerLeft =
  SENTENCE_OPTICAL_CENTER_X -
  (OPENER_WIDTH + SUBJECT_WIDTH + VERB_WIDTH + SENTENCE_GAP * 2) / 2;
const originalSubjectLeft = originalOpenerLeft + OPENER_WIDTH + SENTENCE_GAP;
const originalVerbLeft = originalSubjectLeft + SUBJECT_WIDTH + SENTENCE_GAP;

const GrammarModule: React.FC<{
  name: string;
  label: string;
  left: number;
  top: number;
  width: number;
  appear: number;
  tone?: "neutral" | "clay" | "green";
  fontSize?: number;
  rotate?: number;
  scale?: number;
  error?: number;
  role?: string;
  roleOpacity?: number;
  alternateLabel?: string;
  alternateProgress?: number;
}> = ({
  name,
  label,
  left,
  top,
  width,
  appear,
  tone = "neutral",
  fontSize = 42,
  rotate = 0,
  scale = 1,
  error = 0,
  role,
  roleOpacity = 0,
  alternateLabel,
  alternateProgress = 0,
}) => {
  const isGreen = tone === "green";
  const isNarrowRole = role === "AUXILIARY" || role === "SUBJECT";
  const alternateIsVisible = Boolean(
    alternateLabel && alternateProgress >= 0.5,
  );
  const primaryExitProgress = Math.min(alternateProgress * 2, 1);
  const alternateEntryProgress = Math.max((alternateProgress - 0.5) * 2, 0);

  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        left,
        top,
        width,
        height: 154,
        borderRadius: 30,
        border: `3px solid ${error > 0.1 ? colors.red : colors.ink}`,
        backgroundColor: isGreen
          ? colors.green
          : tone === "clay"
            ? "#F3E9DD"
            : colors.surface,
        color: isGreen ? colors.white : colors.ink,
        boxShadow: "0 12px 24px rgba(44,44,36,0.10)",
        opacity: appear,
        rotate: `${rotate}deg`,
        scale,
        zIndex: 30,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 12px",
          borderRadius: 27,
          overflow: "hidden",
          fontFamily: name.includes("subject I") ? SERIF : SANS,
          fontSize,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: name.includes("opener") ? 0.2 : 0,
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
      >
        <span
          style={{
            position: "absolute",
            opacity: alternateIsVisible ? 0 : 1,
            translate: alternateLabel
              ? `0px ${-primaryExitProgress * 8}px`
              : undefined,
            scale: alternateLabel ? 1 - primaryExitProgress * 0.04 : 1,
          }}
        >
          {label}
        </span>
        {alternateLabel ? (
          <span
            style={{
              position: "absolute",
              opacity: alternateIsVisible ? 1 : 0,
              translate: `0px ${(1 - alternateEntryProgress) * 8}px`,
              scale: 0.96 + alternateEntryProgress * 0.04,
            }}
          >
            {alternateLabel}
          </span>
        ) : null}
      </div>
      {role ? (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: -60,
            width: isNarrowRole ? width : undefined,
            minWidth: isNarrowRole ? 0 : 100,
            height: 44,
            boxSizing: "border-box",
            padding: isNarrowRole ? "0 4px" : "0 12px",
            borderRadius: 12,
            border: `2px solid ${colors.clay}`,
            backgroundColor: colors.surface,
            color: colors.clay,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: SANS,
            fontSize: isNarrowRole ? 15 : 16,
            fontWeight: 900,
            letterSpacing: isNarrowRole ? 0.6 : 1.2,
            opacity: roleOpacity,
            translate: "-50% 0",
            whiteSpace: "nowrap",
          }}
        >
          {role}
        </div>
      ) : null}
    </Interactive.Div>
  );
};

const InversionScanner: React.FC<{
  frame: number;
  active: number;
  stopped: number;
  opacity: number;
}> = ({ frame, active, stopped, opacity }) => (
  <Interactive.Div
    name="Advanced word-order scanner"
    style={{
      position: "absolute",
      left: 180,
      top: 620,
      width: 720,
      height: 300,
      opacity,
      zIndex: 22,
    }}
  >
    <svg
      width="720"
      height="300"
      viewBox="0 0 720 300"
      style={{ position: "absolute", inset: 0 }}
    >
      <path
        d="M26 286 V104 C26 40 82 18 142 18 H578 C638 18 694 40 694 104 V286"
        fill="none"
        stroke={colors.ink}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
    <div
      style={{
        position: "absolute",
        left: 66,
        top: 78,
        width: 588,
        height: 6,
        borderRadius: 999,
        backgroundColor: colors.line,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: move(frame, [40, 62], [0, 558], workshopEaseInOut),
          top: -9,
          width: 24,
          height: 24,
          borderRadius: 8,
          backgroundColor: stopped > 0.1 ? colors.red : colors.clay,
          boxShadow: "0 6px 12px rgba(44,44,36,0.10)",
          opacity: active,
        }}
      />
    </div>
    <div
      style={{
        position: "absolute",
        left: move(frame, [40, 62], [80, 638], workshopEaseInOut),
        top: 104,
        width: 3,
        height: 170,
        borderRadius: 999,
        backgroundColor: stopped > 0.1 ? colors.red : colors.clay,
        opacity: active * 0.74,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 160,
        top: -18,
        width: 400,
        height: 56,
        borderRadius: 15,
        border: `2px solid ${stopped > 0.1 ? colors.red : colors.clay}`,
        backgroundColor: colors.surface,
        color: stopped > 0.1 ? colors.red : colors.clay,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: SANS,
        fontSize: 23,
        fontWeight: 900,
        letterSpacing: 1.5,
        opacity: active,
        boxShadow: "0 8px 18px rgba(44,44,36,0.08)",
      }}
    >
      {stopped > 0.1 ? "AUXILIARY MISSING" : "CHECKING WORD ORDER"}
    </div>
  </Interactive.Div>
);

const RuleBlueprint: React.FC<{ opacity: number }> = ({ opacity }) => {
  return (
    <Interactive.Div
      name="C1 inversion blueprint"
      style={{
        position: "absolute",
        left: 190,
        top: 1120,
        width: 700,
        height: 165,
        boxSizing: "border-box",
        padding: "22px 28px",
        borderRadius: 28,
        border: `3px solid ${colors.line}`,
        backgroundColor: "rgba(255,254,250,0.88)",
        color: colors.inkSoft,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 17,
        fontFamily: SANS,
        fontSize: 34,
        lineHeight: 1,
        fontWeight: 900,
        letterSpacing: 0.5,
        opacity,
        zIndex: 32,
        boxShadow: "0 16px 34px rgba(44,44,36,0.07)",
      }}
    >
      <div>OPENER → AUXILIARY</div>
      <div>SUBJECT → BASE VERB</div>
    </Interactive.Div>
  );
};

const LayoutVerificationOverlay: React.FC<{
  blueprintOpacity: number;
  endProgress: number;
  teachingShiftY: number;
  workshopOpacity: number;
}> = ({ blueprintOpacity, endProgress, teachingShiftY, workshopOpacity }) => (
  <Interactive.Div
    name="Temporary layout verification guides"
    style={{
      position: "absolute",
      inset: 0,
      zIndex: 90,
      pointerEvents: "none",
    }}
  >
    <div
      style={{
        position: "absolute",
        left: CANVAS_CENTER_X - 1,
        top: 0,
        width: 2,
        height: 1920,
        backgroundColor: colors.clay,
        opacity: 0.72,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 30,
        top: 150,
        width: 1020,
        height: 1370,
        boxSizing: "border-box",
        border: `2px dashed ${colors.green}`,
        borderRadius: 60,
        opacity: workshopOpacity * 0.82,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 130,
        top: 378 + teachingShiftY,
        width: 790,
        height: 744 + blueprintOpacity * 205,
        boxSizing: "border-box",
        border: `2px solid ${colors.clay}`,
        borderRadius: 18,
        opacity: workshopOpacity * 0.82,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 130,
        top: 690 + teachingShiftY,
        width: 790,
        height: 270,
        boxSizing: "border-box",
        border: `2px dashed ${colors.green}`,
        borderRadius: 18,
        opacity: workshopOpacity * 0.82,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 30,
        top: 400,
        width: 1020,
        height: 920,
        boxSizing: "border-box",
        border: `2px solid ${colors.green}`,
        borderRadius: 60,
        opacity: endProgress * 0.9,
      }}
    />
  </Interactive.Div>
);

export const OnlyThenVideo: React.FC<OnlyThenVideoProps> = ({
  showPlatformOverlay = false,
  showLayoutGuides = false,
}) => {
  const frame = useCurrentFrame();

  const endProgress = progress(frame, 262, 272);
  const workshopOpacity = 1 - endProgress;
  const scannerActive = progress(frame, 38, 44) * (1 - progress(frame, 74, 84));
  const scannerStopped =
    progress(frame, 62, 70) * (1 - progress(frame, 82, 90));
  const inversionMove = progress(frame, 86, 102);
  const baseVerbProgress = progress(frame, 106, 122);
  const correction = progress(frame, 124, 138);
  const baseVerbFocus =
    progress(frame, 232, 242) * (1 - progress(frame, 259, 268));

  const openerLeft = move(
    frame,
    [0, 86, 102],
    [originalOpenerLeft, originalOpenerLeft, correctedOpenerLeft],
    workshopEase,
  );
  const subjectLeft = move(
    frame,
    [0, 86, 102],
    [originalSubjectLeft, originalSubjectLeft, correctedSubjectLeft],
    workshopEase,
  );
  const verbLeft = move(
    frame,
    [0, 86, 102],
    [originalVerbLeft, originalVerbLeft, correctedVerbLeft],
    workshopEase,
  );
  const didTop = move(frame, [86, 102], [930, 770], workshopEase);

  const hookOpacity = progress(frame, -6, 2) * (1 - progress(frame, 34, 41));
  const problemOpacity =
    progress(frame, 34, 41) * (1 - progress(frame, 82, 89));
  const explanationOpacity =
    progress(frame, 82, 89) * (1 - progress(frame, 118, 125));
  const correctOpacity =
    progress(frame, 118, 125) * (1 - progress(frame, 226, 233));
  const blueprintOpacity =
    progress(frame, 151, 164) * (1 - progress(frame, 224, 237));
  const baseVerbTextOpacity =
    progress(frame, 226, 233) * (1 - progress(frame, 259, 266));
  const finalTextOpacity = progress(frame, 263, 271);
  const finalLogoOpacity = progress(frame, 264, 268);
  const teachingShiftY =
    40 + move(frame, [145, 164, 224, 237], [32, 0, 0, 32], workshopEaseInOut);

  return (
    <AbsoluteFill
      name="Only then inversion explainer"
      style={{
        backgroundColor: colors.canvas,
        color: colors.ink,
        fontFamily: SANS,
        overflow: "hidden",
      }}
    >
      <WorkshopBackdrop
        frame={frame}
        endProgress={endProgress}
        centered
        teachingShiftY={teachingShiftY}
      />
      <OfficialLogoLockup
        left={CANVAS_CENTER_X}
        top={270}
        large
        centered
        opacity={1 - endProgress}
      />

      <LessonText
        name="Advanced grammar hook"
        top={396 + teachingShiftY}
        opacity={hookOpacity}
        size={82}
        style={{ left: 130, width: 820, textAlign: "center" }}
      >
        Looks advanced?
      </LessonText>
      <LessonText
        name="Inversion problem"
        top={396 + teachingShiftY}
        opacity={problemOpacity}
        size={76}
        style={{ left: 130, width: 820, textAlign: "center" }}
      >
        <span style={{ color: colors.red }}>Inversion</span> required.
      </LessonText>
      <LessonText
        name="Auxiliary explanation"
        top={396 + teachingShiftY}
        opacity={explanationOpacity}
        size={64}
        style={{ left: 120, width: 840, textAlign: "center" }}
      >
        Add <span style={{ color: colors.green }}>&ldquo;did&rdquo;</span>{" "}
        before the subject.
      </LessonText>
      <LessonText
        name="Base verb reminder"
        top={396 + teachingShiftY}
        opacity={baseVerbTextOpacity}
        size={74}
        style={{ left: 130, width: 820, textAlign: "center" }}
      >
        Base verb, <span style={{ color: colors.red }}>not past.</span>
      </LessonText>

      <Interactive.Div
        name="Correct state label"
        style={{
          position: "absolute",
          left: CANVAS_CENTER_X,
          top: 402 + teachingShiftY,
          height: 84,
          padding: "0 36px",
          borderRadius: 999,
          border: `3px solid ${colors.green}`,
          backgroundColor: "#EDF1E9",
          color: colors.green,
          display: "flex",
          alignItems: "center",
          gap: 15,
          fontFamily: SANS,
          fontSize: 42,
          fontWeight: 900,
          opacity: correctOpacity,
          translate: "-50% 0",
          zIndex: 55,
        }}
      >
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            backgroundColor: colors.green,
            color: colors.white,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
          }}
        >
          ✓
        </span>
        C1 inversion
      </Interactive.Div>

      <Interactive.Div
        name="Advanced sentence workshop stage"
        style={{
          position: "absolute",
          inset: 0,
          opacity: workshopOpacity,
          translate: `0px ${teachingShiftY}px`,
        }}
      >
        <InversionScanner
          frame={frame}
          active={scannerActive}
          stopped={scannerStopped}
          opacity={progress(frame, 35, 42)}
        />
        <SentenceTrack
          frame={frame}
          success={correction}
          opacity={progress(frame, -6, 4)}
          top={968}
          prominent
          wide
        />

        <GrammarModule
          name="limiting opener module"
          label="ONLY THEN"
          left={openerLeft}
          top={770}
          width={OPENER_WIDTH}
          appear={progress(frame, -6, 2)}
          tone="clay"
          fontSize={38}
          role="OPENER"
          roleOpacity={
            progress(frame, 45, 58) * (1 - progress(frame, 225, 238))
          }
        />
        <GrammarModule
          name="subject I module"
          label="I"
          left={subjectLeft}
          top={770}
          width={SUBJECT_WIDTH}
          appear={progress(frame, -5, 3)}
          fontSize={72}
          role="SUBJECT"
          roleOpacity={progress(frame, 96, 104)}
        />
        <GrammarModule
          name="past-to-base verb module"
          label="UNDERSTOOD"
          alternateLabel="UNDERSTAND"
          alternateProgress={baseVerbProgress}
          left={verbLeft}
          top={770}
          width={VERB_WIDTH}
          appear={progress(frame, -4, 5)}
          tone="green"
          fontSize={36}
          error={scannerStopped}
          role="BASE VERB"
          roleOpacity={Math.max(progress(frame, 108, 126), baseVerbFocus)}
          scale={1 + baseVerbFocus * 0.01}
        />
        <GrammarModule
          name="inserted auxiliary DID module"
          label="DID"
          left={correctedAuxiliaryLeft}
          top={didTop}
          width={AUXILIARY_WIDTH}
          appear={progress(frame, 86, 92)}
          tone="green"
          fontSize={53}
          rotate={move(frame, [86, 102], [-2, 0], workshopEase)}
          scale={0.98 + inversionMove * 0.02}
          role="AUXILIARY"
          roleOpacity={progress(frame, 96, 104)}
        />

        <RuleBlueprint opacity={blueprintOpacity} />
      </Interactive.Div>

      <Interactive.Div
        name="Advanced grammar branded end"
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(253,252,248,0.86)",
          opacity: endProgress,
          zIndex: 58,
        }}
      >
        <Interactive.Div
          name="Centered final teaching card"
          style={{
            position: "absolute",
            left: 30,
            top: 400,
            width: 1020,
            height: 920,
            borderRadius: 60,
            border: `1px solid ${colors.line}`,
            backgroundColor: "rgba(255,254,250,0.88)",
            boxShadow: "0 28px 80px rgba(44,44,36,0.08)",
            opacity: finalTextOpacity,
            translate: `0px ${(1 - finalTextOpacity) * 16}px`,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 100,
              top: 90,
              width: 820,
              textAlign: "center",
              color: colors.ink,
              fontFamily: SERIF,
              fontSize: 86,
              lineHeight: 1.06,
              fontWeight: 700,
              letterSpacing: -3,
            }}
          >
            Only then did I<br />
            understand. <span style={{ color: colors.green }}>✓</span>
          </div>
          <div
            style={{
              position: "absolute",
              left: 110,
              top: 360,
              width: 800,
              textAlign: "center",
              color: colors.inkSoft,
              fontFamily: SANS,
              fontSize: 44,
              lineHeight: 1.2,
              fontWeight: 800,
              letterSpacing: -0.7,
            }}
          >
            Learn the rule behind the answer.
          </div>
          <div
            style={{
              position: "absolute",
              left: 140,
              top: 500,
              width: 740,
              height: 34,
              borderRadius: 14,
              border: `3px solid ${colors.ink}`,
              backgroundColor: colors.muted,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 17,
                right: 17,
                top: 10,
                height: 8,
                borderRadius: 999,
                backgroundColor: colors.green,
                boxShadow: "0 0 18px rgba(93,112,82,0.38)",
              }}
            />
          </div>
          <OfficialLogoLockup
            left={510}
            top={650}
            prominent
            centered
            opacity={finalLogoOpacity}
          />
        </Interactive.Div>
      </Interactive.Div>

      <Sequence from={5} layout="none">
        <Audio
          name="Slower, clearer Eliza narration"
          src={staticFile("audio/only-then-eliza-voiceover.mp3")}
          volume={1.12}
        />
      </Sequence>
      <Audio
        name="Advanced sentence-workshop sound design"
        src={staticFile("audio/only-then-sound-design.wav")}
        volume={0.52}
      />

      {showLayoutGuides ? (
        <LayoutVerificationOverlay
          blueprintOpacity={blueprintOpacity}
          endProgress={endProgress}
          teachingShiftY={teachingShiftY}
          workshopOpacity={workshopOpacity}
        />
      ) : null}
      {showPlatformOverlay ? <PlatformReviewOverlay /> : null}
    </AbsoluteFill>
  );
};
