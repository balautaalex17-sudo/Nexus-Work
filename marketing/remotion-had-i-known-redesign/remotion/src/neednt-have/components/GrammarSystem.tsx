import type { CSSProperties, ReactNode } from "react";
import { Easing, Interactive, interpolate } from "remotion";
import { SANS, SERIF } from "../../fonts";
import { colors } from "../../theme";
import {
  BrandLockup,
  PaperCanvas,
} from "../../recognition-recall/components/EditorialSystem";

export const grammarColors = {
  forest: "#52684B",
  sage: "#DCE6D7",
  sageLight: "#F0F4ED",
  warmRed: "#A15D52",
  redLight: "#F5E9E5",
  warmGrey: "#B9AEA1",
  greyLight: "#F1EDE8",
  greyInk: "#5F5952",
} as const;

const grammarEase = Easing.bezier(0.22, 1, 0.36, 1);

export const sceneProgress = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: grammarEase,
  });

export const sceneOpacity = (
  frame: number,
  duration: number,
  keepFirstFrame = false,
) => {
  const enter = keepFirstFrame ? 1 : 0.72 + sceneProgress(frame, 0, 5) * 0.28;
  const restrainedExit = sceneProgress(frame, duration - 3, duration) * 0.12;
  return enter * (1 - restrainedExit);
};

export const GrammarCanvas: React.FC<{
  children: ReactNode;
  name: string;
  section?: string;
}> = ({ children, name, section = "C1 GRAMMAR" }) => (
  <PaperCanvas name={name}>
    <BrandLockup compact />
    <Interactive.Div
      name="Editorial lesson label"
      style={{
        position: "absolute",
        right: 220,
        top: 76,
        color: colors.inkSoft,
        fontFamily: SANS,
        fontSize: 20,
        lineHeight: 1,
        fontWeight: 700,
        letterSpacing: 3.4,
      }}
    >
      {section}
    </Interactive.Div>
    {children}
  </PaperCanvas>
);

export const EditorialHeadline: React.FC<{
  children: ReactNode;
  top: number;
  fontSize?: number;
  opacity?: number;
  color?: string;
  style?: CSSProperties;
  name: string;
}> = ({
  children,
  top,
  fontSize = 76,
  opacity = 1,
  color = colors.ink,
  style,
  name,
}) => (
  <Interactive.Div
    name={name}
    style={{
      position: "absolute",
      left: 170,
      width: 740,
      top,
      color,
      fontFamily: SERIF,
      fontSize,
      lineHeight: 1.02,
      fontWeight: 700,
      letterSpacing: -3.1,
      textAlign: "center",
      opacity,
      ...style,
    }}
  >
    {children}
  </Interactive.Div>
);

export const Kicker: React.FC<{
  children: ReactNode;
  top: number;
  opacity?: number;
  color?: string;
}> = ({ children, top, opacity = 1, color = grammarColors.forest }) => (
  <div
    style={{
      position: "absolute",
      left: 220,
      width: 640,
      top,
      color,
      fontFamily: SANS,
      fontSize: 23,
      lineHeight: 1,
      fontWeight: 800,
      letterSpacing: 4.2,
      textAlign: "center",
      opacity,
    }}
  >
    {children}
  </div>
);

export const DinnerAlreadySet: React.FC<{
  progress: number;
  opacity?: number;
  style?: CSSProperties;
}> = ({ progress, opacity = 1, style }) => (
  <Interactive.Svg
    name="Dinner already covered illustration"
    width="720"
    height="520"
    viewBox="0 0 720 520"
    style={{ position: "absolute", opacity, ...style }}
  >
    <path
      d="M92 294 H628"
      stroke={colors.ink}
      strokeWidth="14"
      strokeLinecap="round"
      pathLength="1"
      strokeDasharray="1"
      strokeDashoffset={1 - progress}
    />
    <path
      d="M142 304 L108 470 M578 304 L612 470"
      stroke={colors.inkMid}
      strokeWidth="11"
      strokeLinecap="round"
      opacity={progress}
    />
    {[202, 518].map((x) => (
      <g key={x} opacity={progress}>
        <ellipse
          cx={x}
          cy="272"
          rx="76"
          ry="22"
          fill={grammarColors.sageLight}
          stroke={grammarColors.forest}
          strokeWidth="5"
        />
        <ellipse
          cx={x}
          cy="270"
          rx="39"
          ry="11"
          fill={colors.surface}
          stroke={colors.line}
          strokeWidth="3"
        />
      </g>
    ))}
    <path
      d="M270 260 C276 168 444 168 450 260"
      fill={grammarColors.sage}
      stroke={grammarColors.forest}
      strokeWidth="6"
      pathLength="1"
      strokeDasharray="1"
      strokeDashoffset={1 - progress}
    />
    <path
      d="M254 264 H466"
      stroke={grammarColors.forest}
      strokeWidth="8"
      strokeLinecap="round"
      opacity={progress}
    />
    <circle
      cx="360"
      cy="165"
      r="12"
      fill={grammarColors.forest}
      opacity={progress}
    />
    <g opacity={progress}>
      <rect
        x="260"
        y="350"
        width="200"
        height="62"
        rx="31"
        fill={colors.surface}
        stroke={grammarColors.forest}
        strokeWidth="3"
      />
      <text
        x="360"
        y="390"
        fill={grammarColors.forest}
        fontFamily={SANS}
        fontSize="25"
        fontWeight="800"
        letterSpacing="3"
        textAnchor="middle"
      >
        ALREADY READY
      </text>
    </g>
  </Interactive.Svg>
);

export const ShoppingBag: React.FC<{
  progress: number;
  state: "happened" | "unspecified";
  style?: CSSProperties;
}> = ({ progress, state, style }) => {
  const happened = state === "happened";
  const stroke = happened ? grammarColors.forest : grammarColors.warmGrey;

  return (
    <Interactive.Svg
      name={happened ? "Food shopping happened" : "Food shopping unspecified"}
      width="250"
      height="250"
      viewBox="0 0 250 250"
      style={{ position: "absolute", ...style }}
    >
      <path
        d="M48 76 H202 L188 220 H62 Z"
        fill={happened ? grammarColors.sageLight : colors.surface}
        stroke={stroke}
        strokeWidth="6"
        strokeLinejoin="round"
        strokeDasharray={happened ? undefined : "11 10"}
        opacity={0.38 + progress * 0.62}
      />
      <path
        d="M84 82 C84 27 166 27 166 82"
        fill="none"
        stroke={stroke}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={happened ? undefined : "11 10"}
        pathLength="1"
        strokeDashoffset={1 - progress}
      />
      <g opacity={happened ? progress : progress * 0.35}>
        <path
          d="M92 154 C75 128 93 107 118 120 C137 92 173 114 163 144 C184 156 173 187 145 184 H102 C77 183 69 162 92 154 Z"
          fill={happened ? grammarColors.sage : grammarColors.greyLight}
          stroke={stroke}
          strokeWidth="4"
        />
        <path
          d="M127 119 C122 99 131 85 148 79"
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
      {happened ? (
        <g opacity={progress}>
          <circle cx="196" cy="198" r="35" fill={grammarColors.forest} />
          <path
            d="M179 198 L191 210 L214 184"
            fill="none"
            stroke={colors.white}
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ) : (
        <text
          x="194"
          y="221"
          fill={grammarColors.warmGrey}
          fontFamily={SERIF}
          fontSize="82"
          fontWeight="700"
          textAnchor="middle"
          opacity={progress}
        >
          ?
        </text>
      )}
    </Interactive.Svg>
  );
};

export type ActionState = "happened" | "unspecified";

export const NecessityActionBoard: React.FC<{
  actionState: ActionState;
  progress: number;
  actionTransition?: number;
  top?: number;
  opacity?: number;
  name?: string;
}> = ({
  actionState,
  progress,
  actionTransition = 1,
  top = 620,
  opacity = 1,
  name = "Necessity and action state board",
}) => {
  const happened = actionState === "happened";
  const actionColor = happened ? grammarColors.forest : grammarColors.greyInk;

  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        left: 220,
        top,
        width: 640,
        height: 610,
        borderTop: `2px solid ${colors.ink}`,
        borderBottom: `2px solid ${colors.ink}`,
        backgroundColor: "rgba(255,254,250,0.54)",
        opacity,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 286,
          height: 1,
          backgroundColor: colors.line,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 48,
          top: 48,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 23,
          fontWeight: 800,
          letterSpacing: 3.8,
        }}
      >
        NECESSITY
      </div>
      <div
        style={{
          position: "absolute",
          left: 48,
          top: 102,
          color: grammarColors.warmRed,
          fontFamily: SERIF,
          fontSize: 72,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: -2.4,
        }}
      >
        NO NEED
      </div>
      <div
        style={{
          position: "absolute",
          left: 48,
          top: 194,
          width: 314 * progress,
          height: 5,
          borderRadius: 99,
          backgroundColor: grammarColors.warmRed,
          rotate: "-3deg",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 52,
          top: 72,
          width: 112,
          height: 112,
          borderRadius: "50%",
          border: `4px solid ${grammarColors.warmRed}`,
          backgroundColor: grammarColors.redLight,
          color: grammarColors.warmRed,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: SANS,
          fontSize: 48,
          fontWeight: 800,
          opacity: progress,
        }}
      >
        ×
      </div>
      <div
        style={{
          position: "absolute",
          left: 48,
          top: 334,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 23,
          fontWeight: 800,
          letterSpacing: 3.8,
        }}
      >
        ACTION
      </div>
      <div
        style={{
          position: "absolute",
          left: 48,
          top: 388,
          color: actionColor,
          fontFamily: SERIF,
          fontSize: happened ? 62 : 48,
          lineHeight: 1,
          fontWeight: 700,
          letterSpacing: -2.1,
          opacity: actionTransition,
        }}
      >
        {happened ? "HAPPENED" : "NOT SPECIFIED"}
      </div>
      <ShoppingBag
        progress={progress * actionTransition}
        state={actionState}
        style={{ right: 8, top: 342, scale: 0.58 }}
      />
    </Interactive.Div>
  );
};

export const MeaningCard: React.FC<{
  phrase: string;
  action: "HAPPENED" | "NOT SPECIFIED";
  explanation: string;
  tone: "happened" | "unspecified";
  top: number;
  opacity?: number;
  progress?: number;
}> = ({
  phrase,
  action,
  explanation,
  tone,
  top,
  opacity = 1,
  progress = 1,
}) => {
  const happened = tone === "happened";
  const accent = happened ? grammarColors.forest : grammarColors.warmGrey;
  const actionColor = happened ? grammarColors.forest : grammarColors.greyInk;

  return (
    <Interactive.Div
      name={`${phrase} compact meaning card`}
      style={{
        position: "absolute",
        left: 220,
        top,
        width: 640,
        height: 420,
        border: `2px solid ${accent}`,
        backgroundColor: happened
          ? grammarColors.sageLight
          : grammarColors.greyLight,
        opacity,
        translate: `0px ${(1 - progress) * 18}px`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          top: 30,
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 44,
          lineHeight: 1.05,
          fontWeight: 700,
          letterSpacing: -1.6,
          textAlign: "center",
        }}
      >
        {phrase}
      </div>
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          top: 168,
          height: 1,
          backgroundColor: accent,
          opacity: 0.52,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 44,
          top: 214,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 21,
          fontWeight: 800,
          letterSpacing: 3.6,
        }}
      >
        ACTION
      </div>
      <div
        style={{
          position: "absolute",
          left: 44,
          top: 258,
          color: actionColor,
          fontFamily: SANS,
          fontSize: 39,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 1.6,
        }}
      >
        {action}
      </div>
      <div
        style={{
          position: "absolute",
          left: 44,
          right: 44,
          bottom: 40,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 37,
          lineHeight: 1.16,
          fontWeight: 650,
        }}
      >
        {explanation}
      </div>
    </Interactive.Div>
  );
};

export const QuestionOption: React.FC<{
  letter: "A" | "B";
  text: string;
  selected: boolean;
  top: number;
  opacity?: number;
}> = ({ letter, text, selected, top, opacity = 1 }) => (
  <Interactive.Div
    name={`Quick-check option ${letter}`}
    style={{
      position: "absolute",
      left: 220,
      top,
      width: 640,
      height: 170,
      border: `3px solid ${selected ? grammarColors.forest : colors.line}`,
      backgroundColor: selected ? grammarColors.sageLight : colors.surface,
      display: "flex",
      alignItems: "center",
      padding: "0 34px",
      boxShadow: selected
        ? "0 18px 42px rgba(82,104,75,0.15)"
        : "0 12px 28px rgba(44,44,36,0.05)",
      opacity,
    }}
  >
    <div
      style={{
        width: 78,
        height: 78,
        borderRadius: "50%",
        backgroundColor: selected ? grammarColors.forest : colors.muted,
        color: selected ? colors.white : colors.ink,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: SANS,
        fontSize: 34,
        fontWeight: 800,
        flexShrink: 0,
      }}
    >
      {letter}
    </div>
    <div
      style={{
        marginLeft: 30,
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: 40,
        lineHeight: 1.08,
        fontWeight: 700,
        letterSpacing: -1.2,
      }}
    >
      {text}
    </div>
  </Interactive.Div>
);
