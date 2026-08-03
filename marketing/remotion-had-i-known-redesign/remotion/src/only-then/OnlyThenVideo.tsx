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
  SentenceTrack,
  WorkshopBackdrop,
  workshopEaseInOut,
} from "../i-am-agree/WorkshopAssets";

export type OnlyThenVideoProps = {
  showPlatformOverlay?: boolean;
};

const CENTER_SHIFT_X = 80;
const CANVAS_CENTER_X = 540;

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

  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        left,
        top,
        width,
        height: 130,
        borderRadius: 28,
        border: `4px solid ${error > 0.1 ? colors.red : colors.ink}`,
        backgroundColor: isGreen ? colors.green : tone === "clay" ? "#F3E9DD" : colors.surface,
        color: isGreen ? colors.white : colors.ink,
        boxShadow:
          error > 0.1
            ? "0 0 0 12px rgba(168,84,72,0.08), 0 20px 36px rgba(44,44,36,0.12)"
            : "0 20px 36px rgba(44,44,36,0.12), inset 0 7px 0 rgba(255,255,255,0.22)",
        opacity: appear,
        rotate: `${rotate}deg`,
        scale,
        zIndex: 30,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 18,
          right: 18,
          top: 14,
          height: 9,
          borderRadius: 999,
          backgroundColor: isGreen ? "rgba(255,255,255,0.26)" : colors.accent,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: 8,
          fontFamily: SANS,
          fontSize,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: name.includes("opener") ? 0.6 : 0,
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ position: "absolute", opacity: 1 - alternateProgress }}>{label}</span>
        {alternateLabel ? (
          <span
            style={{
              position: "absolute",
              opacity: alternateProgress,
              translate: `0px ${(1 - alternateProgress) * 10}px`,
            }}
          >
            {alternateLabel}
          </span>
        ) : null}
      </div>
      <div
        style={{
          position: "absolute",
          left: 22,
          right: 22,
          bottom: -10,
          height: 18,
          borderRadius: 7,
          backgroundColor: isGreen ? colors.green : colors.ink,
          opacity: 0.88,
        }}
      />
      {role ? (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: -52,
            minWidth: 118,
            height: 44,
            padding: "0 16px",
            borderRadius: 14,
            border: `3px solid ${colors.clay}`,
            backgroundColor: colors.surface,
            color: colors.clay,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: SANS,
            fontSize: 18,
            fontWeight: 900,
            letterSpacing: 1.8,
            opacity: roleOpacity,
            translate: "-50% 0",
            scale: 0.9 + roleOpacity * 0.1,
            boxShadow: "0 12px 24px rgba(143,94,53,0.12)",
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
      left: 150,
      top: 535,
      width: 620,
      height: 262,
      opacity,
      zIndex: 22,
    }}
  >
    <svg width="620" height="262" viewBox="0 0 620 262" style={{ position: "absolute", inset: 0 }}>
      <path
        d="M26 250 V94 C26 36 74 18 126 18 H494 C546 18 594 36 594 94 V250"
        fill="none"
        stroke={colors.ink}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M52 250 V104 C52 68 82 52 128 52 H492 C538 52 568 68 568 104 V250"
        fill="none"
        stroke={colors.accent}
        strokeWidth="10"
        strokeLinecap="round"
      />
    </svg>
    <div
      style={{
        position: "absolute",
        left: 58,
        top: 70,
        width: 504,
        height: 10,
        borderRadius: 999,
        backgroundColor: colors.line,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: move(frame, [40, 62], [0, 474], workshopEaseInOut),
          top: -10,
          width: 30,
          height: 30,
          borderRadius: 10,
          backgroundColor: stopped > 0.1 ? colors.red : colors.clay,
          boxShadow: stopped > 0.1 ? "0 0 0 8px rgba(168,84,72,0.09)" : "0 0 18px rgba(143,94,53,0.28)",
          opacity: active,
        }}
      />
    </div>
    <div
      style={{
        position: "absolute",
        left: move(frame, [40, 62], [70, 546], workshopEaseInOut),
        top: 94,
        width: 4,
        height: 150,
        borderRadius: 999,
        backgroundColor: stopped > 0.1 ? colors.red : colors.clay,
        boxShadow: stopped > 0.1 ? "0 0 16px rgba(168,84,72,0.32)" : "0 0 16px rgba(143,94,53,0.28)",
        opacity: active * 0.74,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 135,
        top: -16,
        width: 350,
        height: 58,
        borderRadius: 17,
        border: `3px solid ${stopped > 0.1 ? colors.red : colors.clay}`,
        backgroundColor: colors.surface,
        color: stopped > 0.1 ? colors.red : colors.clay,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: SANS,
        fontSize: 21,
        fontWeight: 900,
        letterSpacing: 1.5,
        opacity: active,
        boxShadow: "0 12px 26px rgba(44,44,36,0.09)",
      }}
    >
      {stopped > 0.1 ? "AUXILIARY MISSING" : "CHECKING WORD ORDER"}
    </div>
  </Interactive.Div>
);

const AuxiliarySlot: React.FC<{ open: number; error: number }> = ({ open, error }) => (
  <Interactive.Div
    name="Auxiliary insertion slot"
    style={{
      position: "absolute",
      left: 350,
      top: 638,
      width: 120 * open,
      height: 148,
      borderRadius: 24,
      border: `3px dashed ${error > 0.1 ? colors.red : colors.green}`,
      backgroundColor: error > 0.1 ? "rgba(168,84,72,0.07)" : "rgba(93,112,82,0.08)",
      clipPath: `inset(0 ${100 - open * 100}% 0 0 round 24px)`,
      opacity: open,
      zIndex: 24,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 20,
        top: 12,
        color: error > 0.1 ? colors.red : colors.green,
        fontFamily: SANS,
        fontSize: 16,
        fontWeight: 900,
        letterSpacing: 1.8,
        whiteSpace: "nowrap",
      }}
    >
      AUX SLOT
    </div>
  </Interactive.Div>
);

const RuleBlueprint: React.FC<{ opacity: number }> = ({ opacity }) => {
  return (
    <Interactive.Div
      name="C1 inversion blueprint"
      style={{
        position: "absolute",
        left: 110,
        top: 1035,
        width: 520,
        minHeight: 126,
        padding: "19px 24px",
        borderRadius: 24,
        border: `3px solid ${colors.line}`,
        backgroundColor: "rgba(255,254,250,0.88)",
        color: colors.inkSoft,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
        fontFamily: SANS,
        fontSize: 26,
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

export const OnlyThenVideo: React.FC<OnlyThenVideoProps> = ({ showPlatformOverlay = false }) => {
  const frame = useCurrentFrame();

  const endProgress = progress(frame, 262, 272);
  const workshopOpacity = 1 - endProgress;
  const scannerActive = progress(frame, 38, 44) * (1 - progress(frame, 74, 84));
  const scannerStopped = progress(frame, 62, 70) * (1 - progress(frame, 82, 90));
  const auxiliarySlot = progress(frame, 67, 88) * (1 - progress(frame, 118, 130));
  const inversionMove = progress(frame, 86, 118);
  const baseVerbProgress = progress(frame, 99, 121);
  const correction = progress(frame, 124, 138);
  const baseVerbFocus = progress(frame, 232, 242) * (1 - progress(frame, 259, 268));

  const subjectLeft = move(frame, [0, 86, 118], [360, 360, 482], workshopEaseInOut);
  const verbLeft = move(frame, [0, 86, 118], [456, 456, 576], workshopEaseInOut);
  const verbWidth = move(frame, [99, 121], [350, 230], workshopEaseInOut);
  const didTop = move(frame, [86, 118], [1080, 650], workshopEaseInOut);

  const hookOpacity = progress(frame, -6, 2) * (1 - progress(frame, 30, 38));
  const problemOpacity = progress(frame, 39, 49) * (1 - progress(frame, 81, 91));
  const explanationOpacity = progress(frame, 88, 99) * (1 - progress(frame, 116, 126));
  const correctOpacity = progress(frame, 129, 140) * (1 - progress(frame, 226, 238));
  const blueprintOpacity = progress(frame, 151, 164) * (1 - progress(frame, 224, 237));
  const baseVerbTextOpacity = progress(frame, 231, 241) * (1 - progress(frame, 259, 268));
  const finalTextOpacity = progress(frame, 263, 271);
  const finalLogoOpacity = progress(frame, 264, 268);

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
        horizontalOffset={CENTER_SHIFT_X}
      />
      <OfficialLogoLockup
        left={CANVAS_CENTER_X}
        top={238}
        centered
        opacity={1 - endProgress}
      />

      <LessonText
        name="Advanced grammar hook"
        top={334}
        opacity={hookOpacity}
        size={68}
        style={{ left: 120 + CENTER_SHIFT_X, width: 680, textAlign: "center" }}
      >
        Looks advanced?
      </LessonText>
      <LessonText
        name="Inversion problem"
        top={332}
        opacity={problemOpacity}
        size={62}
        style={{ left: 120 + CENTER_SHIFT_X, width: 680, textAlign: "center" }}
      >
        <span style={{ color: colors.red }}>Inversion</span> required.
      </LessonText>
      <LessonText
        name="Auxiliary explanation"
        top={318}
        opacity={explanationOpacity}
        size={55}
        style={{ left: 112 + CENTER_SHIFT_X, width: 696, textAlign: "center" }}
      >
        Add <span style={{ color: colors.green }}>&ldquo;did&rdquo;</span> before the subject.
      </LessonText>
      <LessonText
        name="Base verb reminder"
        top={330}
        opacity={baseVerbTextOpacity}
        size={61}
        style={{ left: 120 + CENTER_SHIFT_X, width: 680, textAlign: "center" }}
      >
        Base verb, <span style={{ color: colors.red }}>not past.</span>
      </LessonText>

      <Interactive.Div
        name="Correct state label"
        style={{
          position: "absolute",
          left: CANVAS_CENTER_X,
          top: 344,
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
          translate: "-50% 0",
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
        C1 inversion
      </Interactive.Div>

      <Interactive.Div
        name="Advanced sentence workshop stage"
        style={{
          position: "absolute",
          inset: 0,
          opacity: workshopOpacity,
          translate: `${CENTER_SHIFT_X}px 0px`,
          scale: move(frame, [0, 38, 262], [0.985, 1.006, 1.006], workshopEaseInOut),
          transformOrigin: "450px 820px",
        }}
      >
        <InversionScanner frame={frame} active={scannerActive} stopped={scannerStopped} opacity={progress(frame, 35, 42)} />
        <AuxiliarySlot open={auxiliarySlot} error={1 - inversionMove} />
        <SentenceTrack frame={frame} success={correction} opacity={progress(frame, -6, 4)} />

        <GrammarModule
          name="limiting opener module"
          label="ONLY THEN"
          left={98}
          top={650}
          width={248}
          appear={progress(frame, -6, 2)}
          tone="clay"
          fontSize={34}
          role="OPENER"
          roleOpacity={progress(frame, 45, 58) * (1 - progress(frame, 225, 238))}
        />
        <GrammarModule
          name="subject I module"
          label="I"
          left={subjectLeft}
          top={650}
          width={84}
          appear={progress(frame, -5, 3)}
          fontSize={55}
        />
        <GrammarModule
          name="past-to-base verb module"
          label="UNDERSTOOD"
          alternateLabel="UNDERSTAND"
          alternateProgress={baseVerbProgress}
          left={verbLeft}
          top={650}
          width={verbWidth}
          appear={progress(frame, -4, 5)}
          tone="green"
          fontSize={baseVerbProgress < 0.5 ? 31 : 29}
          error={scannerStopped}
          role="BASE VERB"
          roleOpacity={Math.max(progress(frame, 108, 126), baseVerbFocus)}
          scale={1 + baseVerbFocus * 0.025}
        />
        <GrammarModule
          name="inserted auxiliary DID module"
          label="DID"
          left={358}
          top={didTop}
          width={110}
          appear={progress(frame, 84, 94)}
          tone="green"
          fontSize={43}
          rotate={move(frame, [86, 118], [-8, 0], workshopEaseInOut)}
          scale={0.78 + inversionMove * 0.22}
          role="AUXILIARY"
          roleOpacity={progress(frame, 104, 120)}
        />

        <Interactive.Div
          name="DID supply rack"
          style={{
            position: "absolute",
            left: 290,
            top: 1154,
            width: 252,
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
            letterSpacing: 2,
            opacity: progress(frame, 72, 88) * (1 - progress(frame, 118, 130)),
          }}
        >
          AUXILIARY SUPPLY
        </Interactive.Div>

        <Interactive.Div
          name="Correct sentence current"
          style={{
            position: "absolute",
            left: 122,
            top: 804,
            width: 675,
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

        <RuleBlueprint opacity={blueprintOpacity} />
        <GuideCharacter frame={frame} opacity={progress(frame, -4, 8)} endProgress={endProgress} />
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
        <div
          style={{
            position: "absolute",
            left: 120 + CENTER_SHIFT_X,
            top: 368,
            width: 680,
            textAlign: "center",
            color: colors.ink,
            fontFamily: SERIF,
            fontSize: 77,
            lineHeight: 1.08,
            fontWeight: 700,
            letterSpacing: -3,
            opacity: finalTextOpacity,
            translate: `0px ${(1 - finalTextOpacity) * 16}px`,
          }}
        >
          Only then did I<br />
          understand. <span style={{ color: colors.green }}>✓</span>
        </div>
        <div
          style={{
            position: "absolute",
            left: 150 + CENTER_SHIFT_X,
            top: 600,
            width: 620,
            textAlign: "center",
            color: colors.inkSoft,
            fontFamily: SANS,
            fontSize: 37,
            lineHeight: 1.2,
            fontWeight: 800,
            letterSpacing: -0.7,
            opacity: finalTextOpacity,
          }}
        >
          Learn the rule behind the answer.
        </div>
        <div
          style={{
            position: "absolute",
            left: 174 + CENTER_SHIFT_X,
            top: 722,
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
        <OfficialLogoLockup
          left={CANVAS_CENTER_X}
          top={842}
          prominent
          centered
          opacity={finalLogoOpacity}
        />
        <GuideCharacter
          frame={221}
          left={630 + CENTER_SHIFT_X}
          opacity={finalLogoOpacity}
          endProgress={0}
        />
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

      {showPlatformOverlay ? <PlatformReviewOverlay /> : null}
    </AbsoluteFill>
  );
};
