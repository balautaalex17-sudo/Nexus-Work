import type { ReactNode } from "react";
import { Interactive } from "remotion";
import { SANS } from "../../fonts";
import { colors } from "../../theme";
import { thirdConditionalLayout as layout } from "../layout";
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
      width: layout.contentWidth,
      height: layout.choiceBlockHeight,
      opacity,
      translate: `${offsetX}px 0px`,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: layout.choiceBlockHeight / 2,
        height: 3,
        backgroundColor: colors.line,
      }}
    />
    <div style={{ position: "absolute", left: 0, top: 0 }}>
      <LanguageBlock
        name={`Option ${option} condition block`}
        width={layout.choiceBlockWidth}
        height={layout.choiceBlockHeight}
        eyebrow={`${option} · PAST CONDITION`}
        eyebrowFontSize={21}
        contentPadding="22px 15px 20px 12px"
        fontSize={33}
        align="center"
      >
        <div style={{ fontSize: 32, marginBottom: 10, color: colors.inkSoft }}>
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
    <div style={{ position: "absolute", left: layout.choiceResultLeft, top: 0 }}>
      <LanguageBlock
        name={`Option ${option} stable result block`}
        width={layout.choiceBlockWidth}
        height={layout.choiceBlockHeight}
        eyebrow="PAST RESULT"
        eyebrowFontSize={21}
        arrow={false}
        fontSize={41}
        align="center"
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
      left: layout.contentLeft,
      top: 560,
      width: layout.contentWidth,
      height: 430,
      opacity,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: layout.blockWidth,
        color: colors.inkSoft,
        fontFamily: SANS,
        fontSize: 22,
        fontWeight: 900,
        letterSpacing: 2,
        textAlign: "center",
      }}
    >
      PAST CONDITION
    </div>
    <div
      style={{
        position: "absolute",
        left: layout.resultLeft,
        top: 0,
        width: layout.blockWidth,
        color: connectionProgress > 0.4 ? colors.green : colors.inkSoft,
        fontFamily: SANS,
        fontSize: 22,
        fontWeight: 900,
        letterSpacing: 2,
        textAlign: "center",
      }}
    >
      PAST RESULT
    </div>

    <div
      style={{
        position: "absolute",
        left: 0,
        top: 55,
        width: layout.blockWidth,
        height: layout.testBlockHeight,
        clipPath:
          "polygon(0 0, calc(100% - 24px) 0, 100% 50%, calc(100% - 24px) 100%, 0 100%)",
        outline: `2px dashed ${colors.line}`,
        outlineOffset: -8,
        backgroundColor: "rgba(255,254,250,0.34)",
      }}
    >
      {children}
    </div>
    <div style={{ position: "absolute", left: layout.resultLeft, top: 55 }}>
      <LanguageBlock
        name="Stable past result block"
        width={layout.blockWidth}
        height={layout.testBlockHeight}
        tone={connectionProgress > 0.72 ? "forest" : "neutral"}
        eyebrow="RESULT"
        arrow={false}
        fontSize={36}
        align="center"
      >
        {resultText}
      </LanguageBlock>
    </div>

    <svg
      width={layout.contentWidth}
      height="430"
      viewBox={`0 0 ${layout.contentWidth} 430`}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <path
        d="M28 342 H612"
        fill="none"
        stroke={colors.line}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M28 342 H612"
        fill="none"
        stroke={colors.green}
        strokeWidth="7"
        strokeLinecap="round"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - connectionProgress}
      />
      <path
        d="M292 163 H342"
        fill="none"
        stroke={connectionProgress > 0.2 ? colors.green : colors.line}
        strokeWidth="5"
        strokeLinecap="round"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - connectionProgress}
      />
      <path
        d="M332 153 L344 163 L332 173"
        fill="none"
        stroke={connectionProgress > 0.2 ? colors.green : colors.line}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={connectionProgress}
      />
      {[44, 212, 428, 596].map((left, index) => (
        <g key={left}>
          <circle
            cx={left}
            cy="342"
            r="12"
            fill={colors.surface}
            stroke={connectionProgress > index / 4 ? colors.green : colors.inkSoft}
            strokeWidth="3"
          />
          <path
            d={`M${left} 334 V350`}
            stroke={connectionProgress > index / 4 ? colors.green : colors.line}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  </Interactive.Div>
);
