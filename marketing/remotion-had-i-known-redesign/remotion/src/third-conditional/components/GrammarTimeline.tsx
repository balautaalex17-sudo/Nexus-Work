import type { ReactNode } from "react";
import { Interactive } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { LanguageBlock } from "./LanguageBlock";

export const ParallelSentenceTrack: React.FC<{
  option: "A" | "B";
  condition: string;
  conditionColor: string;
  conditionTint: string;
  resultLineOne: string;
  resultLineTwo: string;
  opacity: number;
  offsetX: number;
}> = ({
  option,
  condition,
  conditionColor,
  conditionTint,
  resultLineOne,
  resultLineTwo,
  opacity,
  offsetX,
}) => (
  <Interactive.Div
    name={`Option ${option} sentence timeline`}
    style={{
      position: "relative",
      width: 760,
      height: 184,
      opacity,
      translate: `${offsetX}px 0px`,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 40,
        right: 8,
        top: 88,
        height: 3,
        backgroundColor: colors.line,
      }}
    />
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 61,
        width: 36,
        color: colors.inkSoft,
        fontFamily: SANS,
        fontSize: 28,
        lineHeight: 1,
        fontWeight: 900,
      }}
    >
      {option}
    </div>
    <div style={{ position: "absolute", left: 52, top: 0 }}>
      <LanguageBlock
        name={`Option ${option} condition block`}
        width={328}
        height={176}
        eyebrow="PAST CONDITION"
        fontSize={35}
      >
        <div style={{ fontSize: 26, marginBottom: 7, color: colors.inkSoft }}>
          If I
        </div>
        <div style={{ whiteSpace: "nowrap" }}>
          <span
            style={{
              padding: "2px 7px 4px",
              marginLeft: -7,
              borderRadius: 5,
              backgroundColor: conditionTint,
              color: conditionColor,
            }}
          >
            {condition}
          </span>
          <span>,</span>
        </div>
      </LanguageBlock>
    </div>
    <div style={{ position: "absolute", left: 424, top: 0 }}>
      <LanguageBlock
        name={`Option ${option} stable result block`}
        width={328}
        height={176}
        eyebrow="PAST RESULT"
        arrow={false}
        fontSize={34}
      >
        <div>{resultLineOne}</div>
        <div>{resultLineTwo}</div>
      </LanguageBlock>
    </div>
  </Interactive.Div>
);

export const GrammarTimeline: React.FC<{
  children: ReactNode;
  opacity: number;
  connectionProgress: number;
  resultText: string;
}> = ({ children, opacity, connectionProgress, resultText }) => (
  <Interactive.Div
    name="Past condition to past result timeline"
    style={{
      position: "absolute",
      left: 90,
      top: 560,
      width: 760,
      height: 430,
      opacity,
      translate: `0px ${Math.max(0, 1 - opacity) * 26}px`,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 20,
        top: 0,
        color: colors.inkSoft,
        fontFamily: SANS,
        fontSize: 23,
        fontWeight: 900,
        letterSpacing: 2.2,
      }}
    >
      PAST CONDITION
    </div>
    <div
      style={{
        position: "absolute",
        left: 410,
        top: 0,
        color: connectionProgress > 0.4 ? colors.green : colors.inkSoft,
        fontFamily: SANS,
        fontSize: 23,
        fontWeight: 900,
        letterSpacing: 2.2,
      }}
    >
      PAST RESULT
    </div>

    <div
      style={{
        position: "absolute",
        left: 20,
        top: 55,
        width: 330,
        height: 190,
        clipPath:
          "polygon(0 0, calc(100% - 24px) 0, 100% 50%, calc(100% - 24px) 100%, 0 100%)",
        outline: `2px dashed ${colors.line}`,
        outlineOffset: -8,
        backgroundColor: "rgba(255,254,250,0.34)",
      }}
    >
      {children}
    </div>
    <div style={{ position: "absolute", left: 410, top: 55 }}>
      <LanguageBlock
        name="Stable past result block"
        width={330}
        height={190}
        tone={connectionProgress > 0.72 ? "forest" : "neutral"}
        eyebrow="RESULT"
        arrow={false}
        fontSize={37}
        align="center"
      >
        {resultText}
      </LanguageBlock>
    </div>

    <svg
      width="760"
      height="430"
      viewBox="0 0 760 430"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <path
        d="M48 312 H712"
        fill="none"
        stroke={colors.line}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M48 312 H712"
        fill="none"
        stroke={colors.green}
        strokeWidth="7"
        strokeLinecap="round"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - connectionProgress}
      />
      <path
        d="M345 150 H402"
        fill="none"
        stroke={connectionProgress > 0.2 ? colors.green : colors.line}
        strokeWidth="5"
        strokeLinecap="round"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - connectionProgress}
      />
      <path
        d="M393 140 L404 150 L393 160"
        fill="none"
        stroke={connectionProgress > 0.2 ? colors.green : colors.line}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={connectionProgress}
      />
      {[76, 250, 468, 686].map((left, index) => (
        <g key={left}>
          <circle
            cx={left}
            cy="312"
            r="12"
            fill={colors.surface}
            stroke={connectionProgress > index / 4 ? colors.green : colors.inkSoft}
            strokeWidth="3"
          />
          <path
            d={`M${left} 304 V320`}
            stroke={connectionProgress > index / 4 ? colors.green : colors.line}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  </Interactive.Div>
);
