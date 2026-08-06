import type { CSSProperties, ReactNode } from "react";
import { Easing, Interactive, interpolate } from "remotion";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";
import { PaperCanvas } from "../../recognition-recall/components/EditorialSystem";

export const comparisonColors = {
  economic: "#4F6748",
  economical: "#78896F",
  economicalSoft: "#EEF2EA",
  redSoft: "#F8EEEA",
  gold: "#9A7440",
  goldSoft: "#EEE3CF",
} as const;

export const comparisonEase = Easing.bezier(0.22, 1, 0.36, 1);

export const comparisonProgress = (
  frame: number,
  start: number,
  end: number,
) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: comparisonEase,
  });

export const ComparisonCanvas: React.FC<{
  children: ReactNode;
  name: string;
}> = ({ children, name }) => (
  <PaperCanvas name={name}>
    <div
      style={{
        position: "absolute",
        left: 80,
        top: 112,
        width: 94,
        height: 5,
        backgroundColor: comparisonColors.gold,
        opacity: 0.34,
      }}
    />
    {children}
  </PaperCanvas>
);

export type WordCardTone =
  | "neutral"
  | "economic"
  | "economical"
  | "error";

const toneStyle = (tone: WordCardTone) => {
  if (tone === "economic") {
    return {
      backgroundColor: comparisonColors.economic,
      borderColor: comparisonColors.economic,
      color: colors.white,
      stripe: "rgba(255,255,255,0.34)",
      shadow: "0 18px 42px rgba(79,103,72,0.20)",
    };
  }

  if (tone === "economical") {
    return {
      backgroundColor: comparisonColors.economicalSoft,
      borderColor: comparisonColors.economical,
      color: colors.ink,
      stripe: comparisonColors.economical,
      shadow: "0 18px 42px rgba(79,103,72,0.13)",
    };
  }

  if (tone === "error") {
    return {
      backgroundColor: comparisonColors.redSoft,
      borderColor: colors.red,
      color: colors.red,
      stripe: colors.red,
      shadow: "0 14px 34px rgba(168,84,72,0.13)",
    };
  }

  return {
    backgroundColor: colors.surface,
    borderColor: colors.inkMid,
    color: colors.ink,
    stripe: colors.line,
    shadow: "0 16px 38px rgba(44,44,36,0.09)",
  };
};

const AlignedLetters: React.FC<{
  word: string;
  sharedLength: number;
  maxLength: number;
  fontSize: number;
  highlightEnding: boolean;
  trailingMark?: string;
}> = ({
  word,
  sharedLength,
  maxLength,
  fontSize,
  highlightEnding,
  trailingMark,
}) => (
  <div
    style={{
      width: Math.round(maxLength * fontSize * 0.63),
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-start",
      fontFamily: SANS,
      fontSize,
      lineHeight: 1,
      fontWeight: 800,
      letterSpacing: 1.4,
      whiteSpace: "nowrap",
    }}
  >
    <span>{word.slice(0, sharedLength)}</span>
    <span
      style={{
        color: highlightEnding ? comparisonColors.gold : undefined,
        backgroundColor: highlightEnding
          ? "rgba(238,227,207,0.72)"
          : undefined,
        borderRadius: highlightEnding ? 5 : undefined,
      }}
    >
      {word.slice(sharedLength)}
    </span>
    {trailingMark ? <span>{trailingMark}</span> : null}
  </div>
);

export const ConfusingWordCard: React.FC<{
  word: string;
  sharedLength: number;
  maxLength: number;
  tone?: WordCardTone;
  highlightEnding?: boolean;
  endingLabel?: string;
  trailingMark?: string;
  width?: number;
  height?: number;
  fontSize?: number;
  opacity?: number;
  style?: CSSProperties;
  name?: string;
}> = ({
  word,
  sharedLength,
  maxLength,
  tone = "neutral",
  highlightEnding = false,
  endingLabel,
  trailingMark,
  width = 700,
  height = 132,
  fontSize = 55,
  opacity = 1,
  style,
  name = `${word} confusing-word card`,
}) => {
  const visual = toneStyle(tone);

  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        width,
        height,
        border: `2px solid ${visual.borderColor}`,
        borderRadius: 12,
        backgroundColor: visual.backgroundColor,
        color: visual.color,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: visual.shadow,
        opacity,
        overflow: "visible",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 14,
          right: 14,
          top: 11,
          height: 2,
          backgroundColor: visual.stripe,
          opacity: 0.76,
        }}
      />
      <AlignedLetters
        word={word.toUpperCase()}
        sharedLength={sharedLength}
        maxLength={maxLength}
        fontSize={fontSize}
        highlightEnding={highlightEnding}
        trailingMark={trailingMark}
      />
      {endingLabel && highlightEnding ? (
        <div
          style={{
            position: "absolute",
            right: 18,
            top: -38,
            minWidth: 76,
            padding: "7px 12px 6px",
            border: `1px solid ${comparisonColors.gold}`,
            borderRadius: 99,
            backgroundColor: colors.canvas,
            color: comparisonColors.gold,
            fontFamily: SANS,
            fontSize: 22,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: 1.2,
            textAlign: "center",
          }}
        >
          -{endingLabel.toUpperCase()}
        </div>
      ) : null}
    </Interactive.Div>
  );
};

export const SentenceGap: React.FC<{
  lead: string;
  tail: string;
  answer?: string;
  answerTone?: "economic" | "economical";
  instability?: number;
  answerOpacity?: number;
  top?: number;
  label?: string;
}> = ({
  lead,
  tail,
  answer,
  answerTone = "economic",
  instability = 0,
  answerOpacity = 0,
  top = 330,
  label = "TEST THE MEANING",
}) => {
  const answerColor =
    answerTone === "economic"
      ? comparisonColors.economic
      : comparisonColors.economical;

  return (
    <Interactive.Div
      name={`${lead} sentence gap`}
      style={{
        position: "absolute",
        left: 80,
        top,
        width: 920,
        minHeight: 390,
        padding: "60px 44px 48px",
        borderTop: `1px solid ${colors.line}`,
        borderBottom: `1px solid ${colors.line}`,
        backgroundColor: "rgba(255,254,250,0.56)",
        color: colors.ink,
        fontFamily: SANS,
        textAlign: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 20,
          color: colors.inkSoft,
          fontSize: 23,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 3.6,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 57,
          lineHeight: 1.17,
          fontWeight: 700,
          letterSpacing: -1.6,
        }}
      >
        {lead}
      </div>
      <div
        style={{
          marginTop: 32,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          translate: `${Math.round(instability * 5)}px ${Math.round(instability * -3)}px`,
        }}
      >
        <div
          style={{
            position: "relative",
            width: 438,
            height: 88,
            borderBottom: `4px solid ${instability > 0.08 ? colors.red : answerOpacity > 0.08 ? answerColor : colors.inkMid}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: answerColor,
            fontSize: 48,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: 2.1,
            opacity: 1,
          }}
        >
          <span style={{ opacity: answerOpacity }}>{answer?.toLowerCase()}</span>
          {instability > 0.08 ? (
            <>
              <span
                style={{
                  position: "absolute",
                  left: 118,
                  bottom: -10,
                  width: 72,
                  height: 4,
                  backgroundColor: colors.canvas,
                  rotate: "-5deg",
                }}
              />
              <span
                style={{
                  position: "absolute",
                  right: 80,
                  bottom: -7,
                  width: 54,
                  height: 4,
                  backgroundColor: colors.canvas,
                  rotate: "4deg",
                }}
              />
            </>
          ) : null}
        </div>
        <div
          style={{
            fontSize: 57,
            lineHeight: 1,
            fontWeight: 700,
            letterSpacing: -1.5,
            translate: `${Math.round(instability * 8)}px ${Math.round(instability * 6)}px`,
          }}
        >
          {tail}
        </div>
      </div>
    </Interactive.Div>
  );
};

export const MeaningLabel: React.FC<{
  children: ReactNode;
  tone: "economic" | "economical" | "error";
  opacity?: number;
  top?: number;
}> = ({ children, tone, opacity = 1, top = 1390 }) => {
  const color =
    tone === "economic"
      ? comparisonColors.economic
      : tone === "economical"
        ? comparisonColors.economical
        : colors.red;

  return (
    <Interactive.Div
      name={`${String(children)} meaning label`}
      style={{
        position: "absolute",
        left: "50%",
        top,
        minWidth: 390,
        padding: "16px 26px 14px",
        border: `2px solid ${color}`,
        borderRadius: 99,
        backgroundColor: colors.surface,
        color,
        fontFamily: SANS,
        fontSize: 27,
        lineHeight: 1,
        fontWeight: 800,
        letterSpacing: 2.4,
        textAlign: "center",
        translate: "-50% 0px",
        opacity,
      }}
    >
      {children}
    </Interactive.Div>
  );
};

export const FailedMeaningConnection: React.FC<{
  opacity: number;
  top?: number;
}> = ({ opacity, top = 1280 }) => (
  <Interactive.Div
    name="Failed semantic connection"
    style={{
      position: "absolute",
      left: 410,
      top,
      width: 260,
      height: 70,
      opacity,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 31,
        width: 96,
        height: 3,
        backgroundColor: colors.red,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 164,
        top: 31,
        width: 96,
        height: 3,
        backgroundColor: colors.red,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 116,
        top: 10,
        width: 28,
        height: 50,
        borderLeft: `3px solid ${colors.red}`,
        rotate: "34deg",
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 116,
        top: 10,
        width: 28,
        height: 50,
        borderLeft: `3px solid ${colors.red}`,
        rotate: "-34deg",
      }}
    />
  </Interactive.Div>
);

export const EconomySymbol: React.FC<{
  progress: number;
  left?: number;
  top?: number;
  scale?: number;
}> = ({ progress, left = 290, top = 690, scale = 1 }) => (
  <Interactive.Svg
    name="National economy graph symbol"
    width="500"
    height="430"
    viewBox="0 0 500 430"
    style={{
      position: "absolute",
      left,
      top,
      scale,
      transformOrigin: "center center",
    }}
  >
    <rect
      x="26"
      y="24"
      width="448"
      height="332"
      rx="18"
      fill={colors.surface}
      stroke={colors.line}
      strokeWidth="2"
    />
    {[112, 184, 256].map((y) => (
      <path
        key={y}
        d={`M74 ${y} H426`}
        stroke={colors.line}
        strokeWidth="2"
        strokeDasharray="8 10"
      />
    ))}
    <path
      d="M78 300 C144 282 170 238 220 244 C278 250 302 168 354 176 C390 180 406 126 426 100"
      fill="none"
      stroke={comparisonColors.economic}
      strokeWidth="8"
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength="1"
      strokeDasharray="1"
      strokeDashoffset={1 - progress}
    />
    <circle
      cx="426"
      cy="100"
      r={18 + progress * 3}
      fill={comparisonColors.economic}
      opacity={progress}
    />
    <circle
      cx="132"
      cy="344"
      r="46"
      fill={comparisonColors.goldSoft}
      stroke={comparisonColors.gold}
      strokeWidth="3"
      opacity={progress}
    />
    <text
      x="132"
      y="359"
      fill={comparisonColors.gold}
      fontFamily={SERIF}
      fontSize="48"
      fontWeight="700"
      textAnchor="middle"
    >
      ¤
    </text>
    <text
      x="250"
      y="411"
      fill={colors.inkSoft}
      fontFamily={SANS}
      fontSize="22"
      fontWeight="800"
      letterSpacing="4"
      textAnchor="middle"
    >
      NATIONAL ECONOMY
    </text>
  </Interactive.Svg>
);

export const EfficiencyGauge: React.FC<{
  progress: number;
  left?: number;
  top?: number;
  scale?: number;
}> = ({ progress, left = 290, top = 690, scale = 1 }) => {
  const needleAngle = -70 + progress * 104;

  return (
    <Interactive.Svg
      name="Efficient resource-use gauge"
      width="500"
      height="430"
      viewBox="0 0 500 430"
      style={{
        position: "absolute",
        left,
        top,
        scale,
        transformOrigin: "center center",
      }}
    >
      <rect
        x="26"
        y="24"
        width="448"
        height="332"
        rx="18"
        fill={colors.surface}
        stroke={colors.line}
        strokeWidth="2"
      />
      <path
        d="M108 256 A142 142 0 0 1 392 256"
        fill="none"
        stroke={colors.line}
        strokeWidth="32"
        strokeLinecap="round"
      />
      <path
        d="M108 256 A142 142 0 0 1 392 256"
        fill="none"
        stroke={comparisonColors.economical}
        strokeWidth="32"
        strokeLinecap="round"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - progress * 0.68}
      />
      <g
        style={{
          rotate: `${needleAngle}deg`,
          transformOrigin: "250px 256px",
        }}
      >
        <path
          d="M250 256 L250 142"
          stroke={colors.ink}
          strokeWidth="9"
          strokeLinecap="round"
        />
      </g>
      <circle cx="250" cy="256" r="20" fill={colors.ink} />
      <text
        x="250"
        y="322"
        fill={comparisonColors.economical}
        fontFamily={SANS}
        fontSize="30"
        fontWeight="800"
        letterSpacing="2"
        textAnchor="middle"
      >
        LESS WASTE
      </text>
      <text
        x="250"
        y="411"
        fill={colors.inkSoft}
        fontFamily={SANS}
        fontSize="22"
        fontWeight="800"
        letterSpacing="4"
        textAnchor="middle"
      >
        RESOURCES USED
      </text>
    </Interactive.Svg>
  );
};

export const DefinitionBlock: React.FC<{
  word: string;
  definition: string;
  tone: "economic" | "economical";
  opacity?: number;
  top?: number;
}> = ({ word, definition, tone, opacity = 1, top = 1235 }) => {
  const color =
    tone === "economic"
      ? comparisonColors.economic
      : comparisonColors.economical;

  return (
    <Interactive.Div
      name={`${word} definition`}
      style={{
        position: "absolute",
        left: 110,
        right: 110,
        top,
        color: colors.ink,
        textAlign: "center",
        opacity,
      }}
    >
      <div
        style={{
          color,
          fontFamily: SANS,
          fontSize: 56,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 3.2,
        }}
      >
        {word.toUpperCase()}
      </div>
      <div
        style={{
          marginTop: 24,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 42,
          lineHeight: 1.18,
          fontWeight: 650,
        }}
      >
        {definition}
      </div>
    </Interactive.Div>
  );
};

export const VerticalDivider: React.FC<{ opacity?: number }> = ({
  opacity = 1,
}) => (
  <div
    style={{
      position: "absolute",
      left: 539,
      top: 235,
      bottom: 245,
      width: 2,
      backgroundColor: colors.line,
      opacity,
    }}
  />
);

export const EditorialHeadline: React.FC<{
  children: ReactNode;
  top: number;
  fontSize?: number;
  opacity?: number;
  style?: CSSProperties;
  name: string;
}> = ({ children, top, fontSize = 90, opacity = 1, style, name }) => (
  <Interactive.Div
    name={name}
    style={{
      position: "absolute",
      left: 92,
      right: 92,
      top,
      color: colors.ink,
      fontFamily: SERIF,
      fontSize,
      lineHeight: 0.98,
      fontWeight: 700,
      letterSpacing: -4.2,
      textAlign: "center",
      opacity,
      ...style,
    }}
  >
    {children}
  </Interactive.Div>
);
