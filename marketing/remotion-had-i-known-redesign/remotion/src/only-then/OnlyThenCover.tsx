import { AbsoluteFill, Interactive } from "remotion";
import { SANS, SERIF } from "../fonts";
import { colors } from "../theme";
import {
  GuideCharacter,
  OfficialLogoLockup,
  WorkshopBackdrop,
} from "../i-am-agree/WorkshopAssets";

const CENTER_SHIFT_X = 80;
const CANVAS_CENTER_X = 540;

const SentenceBlock: React.FC<{
  name: string;
  label: string;
  width: number;
  tone?: "paper" | "green" | "error";
}> = ({ name, label, width, tone = "paper" }) => (
  <Interactive.Div
    name={name}
    style={{
      position: "relative",
      width,
      height: 118,
      flexShrink: 0,
      borderRadius: 24,
      border: `4px ${tone === "error" ? "dashed" : "solid"} ${tone === "error" ? colors.red : colors.ink}`,
      backgroundColor:
        tone === "green"
          ? colors.green
          : tone === "error"
            ? "rgba(168, 84, 72, 0.06)"
            : colors.surface,
      color: tone === "green" ? colors.primaryForeground : tone === "error" ? colors.red : colors.ink,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: SANS,
      fontSize: label === "?" ? 58 : label === "I" ? 48 : 32,
      lineHeight: 1,
      fontWeight: 900,
      letterSpacing: label === "I" ? 0 : 0.3,
      boxShadow:
        tone === "error"
          ? "0 0 0 12px rgba(168,84,72,0.05)"
          : "0 14px 0 rgba(44,44,36,0.86), 0 24px 32px rgba(44,44,36,0.10)",
    }}
  >
    {label}
  </Interactive.Div>
);

export const OnlyThenCover: React.FC = () => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <WorkshopBackdrop
      frame={64}
      endProgress={0}
      horizontalOffset={CENTER_SHIFT_X}
    />
    <OfficialLogoLockup left={CANVAS_CENTER_X} top={232} centered />

    <Interactive.Div
      name="C1 word-order badge"
      style={{
        position: "absolute",
        left: CANVAS_CENTER_X,
        top: 310,
        height: 54,
        padding: "0 24px",
        borderRadius: 999,
        border: `3px solid ${colors.green}`,
        backgroundColor: colors.greenSoft,
        color: colors.greenHover,
        display: "flex",
        alignItems: "center",
        fontFamily: SANS,
        fontSize: 24,
        fontWeight: 900,
        letterSpacing: 2.4,
        translate: "-50% 0",
      }}
    >
      C1 · WORD ORDER
    </Interactive.Div>

    <Interactive.Div
      name="Cover headline"
      style={{
        position: "absolute",
        left: 120 + CENTER_SHIFT_X,
        top: 385,
        width: 680,
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: 84,
        lineHeight: 0.98,
        fontWeight: 700,
        letterSpacing: -4.8,
        textAlign: "center",
      }}
    >
      Can you fix <span style={{ color: colors.red }}>this?</span>
    </Interactive.Div>

    <Interactive.Div
      name="Cover curiosity line"
      style={{
        position: "absolute",
        left: 120 + CENTER_SHIFT_X,
        top: 500,
        width: 680,
        color: colors.inkSoft,
        fontFamily: SANS,
        fontSize: 40,
        lineHeight: 1.15,
        fontWeight: 800,
        letterSpacing: -0.6,
        textAlign: "center",
      }}
    >
      It sounds advanced. It’s still wrong.
    </Interactive.Div>

    <Interactive.Div
      name="Grammar challenge panel"
      style={{
        position: "absolute",
        left: 90 + CENTER_SHIFT_X,
        top: 620,
        width: 720,
        height: 650,
        borderRadius: 52,
        border: `3px solid ${colors.line}`,
        backgroundColor: "rgba(255,254,250,0.96)",
        boxShadow: "0 30px 82px rgba(44,44,36,0.13)",
        overflow: "hidden",
      }}
    >
      <Interactive.Div
        name="Order error label"
        style={{
          position: "absolute",
          left: 34,
          top: 38,
          height: 48,
          padding: "0 20px",
          borderRadius: 15,
          border: `3px solid ${colors.red}`,
          backgroundColor: "rgba(168,84,72,0.07)",
          color: colors.red,
          display: "flex",
          alignItems: "center",
          fontFamily: SANS,
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 2.2,
        }}
      >
        WORD ORDER ERROR
      </Interactive.Div>

      <Interactive.Div
        name="Challenge sentence"
        style={{
          position: "absolute",
          left: 32,
          top: 150,
          width: 656,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
        }}
      >
        <SentenceBlock name="Only then block" label="ONLY THEN" width={220} />
        <SentenceBlock name="Subject block" label="I" width={74} />
        <SentenceBlock name="Understood block" label="UNDERSTOOD" width={250} tone="green" />
      </Interactive.Div>

      <Interactive.Div
        name="Sentence assembly rail"
        style={{
          position: "absolute",
          left: 36,
          top: 320,
          width: 648,
          height: 38,
          borderRadius: 999,
          border: `3px solid ${colors.ink}`,
          backgroundColor: colors.muted,
          boxShadow: "inset 0 7px 0 rgba(255,255,255,0.58)",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 22,
            top: 12,
            width: 604,
            height: 7,
            borderRadius: 999,
            backgroundColor: colors.red,
            opacity: 0.72,
          }}
        />
      </Interactive.Div>

      <Interactive.Div
        name="Cover promise"
        style={{
          position: "absolute",
          left: 36,
          bottom: 44,
          width: 490,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 50,
          lineHeight: 1.02,
          fontWeight: 700,
          letterSpacing: -1.8,
        }}
      >
        Fix it in 10 seconds.
      </Interactive.Div>
    </Interactive.Div>

    <GuideCharacter
      frame={64}
      left={630 + CENTER_SHIFT_X}
      opacity={1}
      endProgress={0}
    />

    <Interactive.Div
      name="Bottom series label"
      style={{
        position: "absolute",
        left: 120 + CENTER_SHIFT_X,
        width: 680,
        top: 1370,
        color: colors.greenHover,
        fontFamily: SANS,
        fontSize: 30,
        lineHeight: 1,
        fontWeight: 900,
        letterSpacing: 3.6,
        textAlign: "center",
      }}
    >
      NEXAS WORK · C1 GRAMMAR
    </Interactive.Div>
  </AbsoluteFill>
);
