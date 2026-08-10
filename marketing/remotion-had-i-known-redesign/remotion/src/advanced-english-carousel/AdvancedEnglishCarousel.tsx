import type { ReactNode } from "react";
import { AbsoluteFill, Interactive } from "remotion";
import { OfficialLogoLockup } from "../i-am-agree/WorkshopAssets";
import { SANS, SERIF } from "../fonts";
import { colors } from "../theme";
import {
  advancedEnglishCarousel07,
  type CarouselAnswer,
  type CarouselQuestion,
} from "./content";

export type AdvancedEnglishCarouselProps = {
  slide: 1 | 2 | 3 | 4 | 5 | 6;
};

const PaperTexture = () => (
  <svg
    aria-hidden="true"
    width="1080"
    height="1080"
    viewBox="0 0 1080 1080"
    style={{
      position: "absolute",
      inset: 0,
      opacity: 0.045,
      mixBlendMode: "multiply",
      pointerEvents: "none",
    }}
  >
    <filter id="carousel-paper-grain">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.72"
        numOctaves="3"
        seed="17"
        stitchTiles="stitch"
      />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect
      width="1080"
      height="1080"
      fill="#6F695F"
      filter="url(#carousel-paper-grain)"
    />
  </svg>
);

const ProgressDots: React.FC<{ active: number; large?: boolean }> = ({
  active,
  large = false,
}) => (
  <Interactive.Div
    name="Three-question progress motif"
    style={{
      display: "flex",
      alignItems: "center",
      gap: large ? 24 : 14,
    }}
  >
    {[1, 2, 3].map((number) => (
      <div
        key={number}
        style={{
          width: large ? 104 : 20,
          height: large ? 104 : 20,
          borderRadius: "50%",
          border: `${large ? 3 : 2}px solid ${number <= active ? colors.green : colors.line}`,
          backgroundColor:
            number < active
              ? colors.green
              : number === active && !large
                ? colors.greenSoft
                : "transparent",
          color: number < active ? colors.white : colors.ink,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: SANS,
          fontSize: large ? 36 : 0,
          lineHeight: 1,
          fontWeight: 900,
        }}
      >
        {large ? number : null}
      </div>
    ))}
  </Interactive.Div>
);

const EditorialFrame: React.FC<{
  slide: number;
  progress: number;
  children: ReactNode;
  showLogo?: boolean;
  showFooter?: boolean;
}> = ({
  slide,
  progress,
  children,
  showLogo = true,
  showFooter = true,
}) => (
  <AbsoluteFill
    name={`Advanced English square carousel slide ${slide}`}
    style={{
      backgroundColor: "#FAF7F0",
      color: colors.ink,
      fontFamily: SANS,
      overflow: "hidden",
    }}
  >
    <Interactive.Div
      name="Muted sage page edge"
      style={{
        position: "absolute",
        right: -130,
        bottom: -176,
        width: 450,
        height: 450,
        borderRadius: "50%",
        backgroundColor: colors.greenSoft,
        opacity: 0.84,
      }}
    />
    <Interactive.Div
      name="Editorial spine"
      style={{
        position: "absolute",
        right: 55,
        top: 178,
        width: 2,
        height: 680,
        backgroundColor: colors.line,
      }}
    />
    <Interactive.Div
      name="Editorial spine marker"
      style={{
        position: "absolute",
        right: 47,
        top: 192 + (slide - 1) * 108,
        width: 18,
        height: 18,
        borderRadius: "50%",
        border: `3px solid ${colors.green}`,
        backgroundColor: "#FAF7F0",
      }}
    />
    <PaperTexture />

    {showLogo ? <OfficialLogoLockup left={80} top={56} large /> : null}
    <Interactive.Div
      name="Carousel edition"
      style={{
        position: "absolute",
        right: 84,
        top: 75,
        color: colors.inkSoft,
        fontFamily: SANS,
        fontSize: 23,
        lineHeight: 1,
        fontWeight: 900,
        letterSpacing: 3,
      }}
    >
      ISSUE {advancedEnglishCarousel07.edition} · {String(slide).padStart(2, "0")} / 06
    </Interactive.Div>
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 84,
        top: 148,
        height: 2,
        backgroundColor: colors.line,
      }}
    />

    {children}

    {showFooter ? (
      <Interactive.Div
        name="Carousel progress footer"
        style={{
          position: "absolute",
          left: 80,
          top: 974,
          display: "flex",
          alignItems: "center",
          gap: 22,
        }}
      >
        <ProgressDots active={progress} />
        <div
          style={{
            color: colors.inkSoft,
            fontFamily: SANS,
            fontSize: 22,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: 1.8,
          }}
        >
          ADVANCED ENGLISH
        </div>
      </Interactive.Div>
    ) : null}
  </AbsoluteFill>
);

const CoverSlide = () => {
  const { cover } = advancedEnglishCarousel07;

  return (
    <EditorialFrame slide={1} progress={0}>
      <Interactive.Div
        name="Weekly quiz label"
        style={{
          position: "absolute",
          left: 80,
          top: 214,
          color: colors.green,
          fontFamily: SANS,
          fontSize: 24,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: 4,
        }}
      >
        WEEKLY ENGLISH QUIZ
      </Interactive.Div>
      <Interactive.Div
        name="Cover headline"
        style={{
          position: "absolute",
          left: 76,
          top: 274,
          width: 860,
          whiteSpace: "pre-line",
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 104,
          lineHeight: 0.92,
          fontWeight: 700,
          letterSpacing: -5.6,
        }}
      >
        {cover.headline}
      </Interactive.Div>
      <Interactive.Div
        name="Cover subheadline"
        style={{
          position: "absolute",
          left: 82,
          top: 498,
          color: colors.inkMid,
          fontFamily: SANS,
          fontSize: 36,
          lineHeight: 1.2,
          fontWeight: 800,
          letterSpacing: -0.8,
        }}
      >
        {cover.subheadline}
      </Interactive.Div>
      <Interactive.Div
        name="Three question promise"
        style={{
          position: "absolute",
          left: 80,
          top: 622,
        }}
      >
        <ProgressDots active={0} large />
      </Interactive.Div>
      <Interactive.Div
        name="No hints note"
        style={{
          position: "absolute",
          left: 82,
          top: 755,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 24,
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: 1.6,
        }}
      >
        3 QUESTIONS · NO HINTS
      </Interactive.Div>
      <Interactive.Div
        name="Primary swipe prompt"
        style={{
          position: "absolute",
          left: 80,
          top: 832,
          width: 754,
          height: 82,
          borderTop: `2px solid ${colors.green}`,
          borderBottom: `2px solid ${colors.green}`,
          color: colors.green,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 4px",
          fontFamily: SANS,
          fontSize: 29,
          lineHeight: 1,
          fontWeight: 900,
        }}
      >
        <span>{cover.prompt}</span>
        <span style={{ fontSize: 42, fontWeight: 400 }}>→</span>
      </Interactive.Div>
    </EditorialFrame>
  );
};

const OptionRow: React.FC<{ letter: "A" | "B"; text: string }> = ({
  letter,
  text,
}) => (
  <Interactive.Div
    name={`Answer option ${letter}`}
    style={{
      width: 824,
      height: 118,
      borderTop: `2px solid ${colors.line}`,
      borderBottom: `2px solid ${colors.line}`,
      backgroundColor: "rgba(255, 254, 250, 0.54)",
      display: "flex",
      alignItems: "center",
      padding: "0 30px",
      gap: 28,
    }}
  >
    <div
      style={{
        width: 56,
        height: 56,
        borderRadius: "50%",
        border: `3px solid ${colors.green}`,
        color: colors.green,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: SANS,
        fontSize: 26,
        lineHeight: 1,
        fontWeight: 900,
      }}
    >
      {letter}
    </div>
    <div
      style={{
        color: colors.ink,
        fontFamily: SANS,
        fontSize: 42,
        lineHeight: 1,
        fontWeight: 850,
        letterSpacing: -0.6,
      }}
    >
      {text}
    </div>
  </Interactive.Div>
);

const QuestionSlide: React.FC<{
  slide: 2 | 3 | 4;
  question: CarouselQuestion;
}> = ({ slide, question }) => (
  <EditorialFrame slide={slide} progress={slide - 1}>
    <Interactive.Div
      name="Question label"
      style={{
        position: "absolute",
        left: 80,
        top: 204,
        color: colors.green,
        fontFamily: SANS,
        fontSize: 25,
        lineHeight: 1,
        fontWeight: 900,
        letterSpacing: 3.8,
      }}
    >
      {question.label}
    </Interactive.Div>
    {question.level ? (
      <Interactive.Div
        name="Question difficulty"
        style={{
          position: "absolute",
          left: 310,
          top: 190,
          height: 48,
          border: `2px solid ${colors.green}`,
          color: colors.green,
          display: "flex",
          alignItems: "center",
          padding: "0 16px",
          fontFamily: SANS,
          fontSize: 20,
          lineHeight: 1,
          fontWeight: 900,
          letterSpacing: 2,
        }}
      >
        {question.level}
      </Interactive.Div>
    ) : null}
    <Interactive.Div
      name="Question number"
      style={{
        position: "absolute",
        right: 90,
        top: 172,
        color: colors.line,
        fontFamily: SERIF,
        fontSize: 88,
        lineHeight: 1,
        fontWeight: 700,
        letterSpacing: -4,
      }}
    >
      0{slide - 1}
    </Interactive.Div>
    <Interactive.Div
      name="Question prompt"
      style={{
        position: "absolute",
        left: 80,
        top: 318,
        width: 834,
        minHeight: 150,
        color: colors.ink,
        fontFamily: SANS,
        fontSize: 58,
        lineHeight: 1.14,
        fontWeight: 850,
        letterSpacing: -2.1,
      }}
    >
      {question.prompt}
    </Interactive.Div>
    <div
      style={{
        position: "absolute",
        left: 80,
        top: 510,
        width: 104,
        height: 6,
        backgroundColor: colors.green,
      }}
    />
    <Interactive.Div
      name="Question choices"
      style={{
        position: "absolute",
        left: 80,
        top: 568,
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}
    >
      <OptionRow letter="A" text={question.options[0]} />
      <OptionRow letter="B" text={question.options[1]} />
    </Interactive.Div>
    <Interactive.Div
      name="Swipe encouragement"
      style={{
        position: "absolute",
        left: 80,
        top: 855,
        width: 824,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        color: colors.inkSoft,
        fontFamily: SANS,
        fontSize: 26,
        lineHeight: 1,
        fontWeight: 800,
      }}
    >
      <span>{question.footer}</span>
      <span style={{ color: colors.green, fontSize: 38, fontWeight: 400 }}>→</span>
    </Interactive.Div>
  </EditorialFrame>
);

const AnswerRow: React.FC<{ answer: CarouselAnswer; index: number }> = ({
  answer,
  index,
}) => (
  <Interactive.Div
    name={`Answer ${index}`}
    style={{
      width: 826,
      minHeight: 190,
      borderTop: `2px solid ${colors.line}`,
      display: "grid",
      gridTemplateColumns: "60px 1fr",
      columnGap: 18,
      padding: "26px 0 22px",
    }}
  >
    <div
      style={{
        width: 52,
        height: 52,
        borderRadius: "50%",
        backgroundColor: colors.green,
        color: colors.white,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: SANS,
        fontSize: 23,
        lineHeight: 1,
        fontWeight: 900,
      }}
    >
      {index}
    </div>
    <div>
      <div
        style={{
          color: colors.ink,
          fontFamily: SANS,
          fontSize: 38,
          lineHeight: 1.2,
          fontWeight: 800,
          letterSpacing: -0.7,
        }}
      >
        {answer.lead}
        <span style={{ color: colors.green, fontWeight: 950 }}>
          {answer.correct}
        </span>
        {answer.tail}
      </div>
      <div
        style={{
          marginTop: 16,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 27,
          lineHeight: 1.18,
          fontWeight: 750,
        }}
      >
        <span style={{ color: colors.green, fontWeight: 900 }}>WHY</span>
        <span style={{ padding: "0 10px", color: colors.line }}>·</span>
        {answer.explanation}
      </div>
    </div>
  </Interactive.Div>
);

const AnswersSlide = () => (
  <EditorialFrame slide={5} progress={4}>
    <Interactive.Div
      name="Answers headline"
      style={{
        position: "absolute",
        left: 76,
        top: 190,
        color: colors.ink,
        fontFamily: SERIF,
        fontSize: 84,
        lineHeight: 1,
        fontWeight: 700,
        letterSpacing: -4.1,
      }}
    >
      ANSWERS
    </Interactive.Div>
    <Interactive.Div
      name="Answer explanation list"
      style={{
        position: "absolute",
        left: 80,
        top: 314,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {advancedEnglishCarousel07.answers.map((answer, index) => (
        <AnswerRow key={answer.correct} answer={answer} index={index + 1} />
      ))}
    </Interactive.Div>
  </EditorialFrame>
);

const ScoreTile: React.FC<{ score: string; highlighted: boolean }> = ({
  score,
  highlighted,
}) => (
  <Interactive.Div
    name={`Score ${score}`}
    style={{
      width: 344,
      height: 118,
      border: `3px solid ${colors.green}`,
      backgroundColor: highlighted
        ? colors.green
        : "rgba(255, 254, 250, 0.52)",
      color: highlighted ? colors.white : colors.ink,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: SANS,
      fontSize: 48,
      lineHeight: 1,
      fontWeight: 950,
      letterSpacing: -1.2,
    }}
  >
    {score}
  </Interactive.Div>
);

const FinalSlide = () => {
  const { final } = advancedEnglishCarousel07;

  return (
    <EditorialFrame
      slide={6}
      progress={3}
      showLogo={false}
      showFooter={false}
    >
      <Interactive.Div
        name="Final score headline"
        style={{
          position: "absolute",
          left: 76,
          top: 194,
          width: 830,
          whiteSpace: "pre-line",
          color: colors.ink,
          fontFamily: SERIF,
          fontSize: 88,
          lineHeight: 0.94,
          fontWeight: 700,
          letterSpacing: -4.8,
        }}
      >
        {final.headline}
      </Interactive.Div>
      <Interactive.Div
        name="Score choices"
        style={{
          position: "absolute",
          left: 80,
          top: 442,
          display: "grid",
          gridTemplateColumns: "344px 344px",
          gap: 22,
        }}
      >
        {final.scores.map((score) => (
          <ScoreTile key={score} score={score} highlighted={score === "3/3"} />
        ))}
      </Interactive.Div>
      <Interactive.Div
        name="Comment score call to action"
        style={{
          position: "absolute",
          left: 80,
          top: 724,
          width: 710,
          height: 86,
          backgroundColor: colors.green,
          color: colors.white,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 30px",
          fontFamily: SANS,
          fontSize: 31,
          lineHeight: 1,
          fontWeight: 950,
          letterSpacing: 1.5,
        }}
      >
        <span>{final.primaryCta}</span>
        <span style={{ fontSize: 38, fontWeight: 400 }}>↗</span>
      </Interactive.Div>
      <Interactive.Div
        name="Save prompt"
        style={{
          position: "absolute",
          left: 82,
          top: 862,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 27,
          lineHeight: 1,
          fontWeight: 800,
        }}
      >
        {final.secondaryCta}
      </Interactive.Div>
      <OfficialLogoLockup left={80} top={956} large />
    </EditorialFrame>
  );
};

export const AdvancedEnglishCarousel: React.FC<
  AdvancedEnglishCarouselProps
> = ({ slide }) => {
  if (slide === 1) return <CoverSlide />;
  if (slide === 2)
    return (
      <QuestionSlide
        slide={2}
        question={advancedEnglishCarousel07.questions[0]}
      />
    );
  if (slide === 3)
    return (
      <QuestionSlide
        slide={3}
        question={advancedEnglishCarousel07.questions[1]}
      />
    );
  if (slide === 4)
    return (
      <QuestionSlide
        slide={4}
        question={advancedEnglishCarousel07.questions[2]}
      />
    );
  if (slide === 5) return <AnswersSlide />;
  return <FinalSlide />;
};
