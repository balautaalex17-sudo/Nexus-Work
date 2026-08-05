import { Interactive } from "remotion";
import { editorialProgress } from "../../animation";
import { SANS } from "../../fonts";
import { colors } from "../../theme";

type SpokenWrittenTransformProps = {
  readonly frame: number;
  readonly top?: number;
  readonly writtenSentence: string;
  readonly spokenSentence: string;
  readonly grammarFirst: string;
  readonly grammarSecond: string;
  readonly contraction: string;
  readonly followingWord: string;
};

const sentenceParts = (
  sentence: string,
  primaryPhrase: string,
  secondaryPhrase: string,
) => {
  const normalizedSentence = sentence.toLowerCase().replace(/’/gu, "'");
  const normalizedPrimary = primaryPhrase.toLowerCase().replace(/’/gu, "'");
  const normalizedSecondary = secondaryPhrase.toLowerCase().replace(/’/gu, "'");
  const primaryStart = normalizedSentence.indexOf(normalizedPrimary);
  const primaryEnd = primaryStart + normalizedPrimary.length;
  const secondaryStart = normalizedSentence.indexOf(
    normalizedSecondary,
    Math.max(0, primaryEnd),
  );
  const secondaryEnd = secondaryStart + normalizedSecondary.length;

  if (primaryStart < 0 || secondaryStart < 0) {
    return {
      before: sentence,
      primary: "",
      between: "",
      secondary: "",
      after: "",
    };
  }

  return {
    before: sentence.slice(0, primaryStart),
    primary: sentence.slice(primaryStart, primaryEnd),
    between: sentence.slice(primaryEnd, secondaryStart),
    secondary: sentence.slice(secondaryStart, secondaryEnd),
    after: sentence.slice(secondaryEnd),
  };
};

export const SpokenWrittenTransform: React.FC<SpokenWrittenTransformProps> = ({
  frame,
  top = 655,
  writtenSentence,
  spokenSentence,
  grammarFirst,
  grammarSecond,
  contraction,
  followingWord,
}) => {
  const written = editorialProgress(frame, 4, 11);
  const connector = editorialProgress(frame, 11, 20);
  const spoken = editorialProgress(frame, 16, 25);
  const writtenParts = sentenceParts(
    writtenSentence,
    `${grammarFirst} ${grammarSecond}`,
    followingWord,
  );
  const spokenParts = sentenceParts(
    spokenSentence,
    contraction,
    followingWord,
  );

  return (
    <Interactive.Div
      name="Written versus spoken sentence transformation"
      style={{ position: "absolute", inset: 0 }}
    >
      <Interactive.Div
        name="Written grammatical form"
        style={{
          position: "absolute",
          left: 220,
          top,
          width: 640,
          color: colors.ink,
          fontFamily: SANS,
          textAlign: "center",
          opacity: written,
          translate: `0px ${(1 - written) * 12}px`,
        }}
      >
        <div
          style={{
            marginBottom: 20,
            color: colors.inkSoft,
            fontSize: 21,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: 3.5,
          }}
        >
          WRITTEN
        </div>
        <div
          style={{
            fontSize: 48,
            lineHeight: 1.18,
            fontWeight: 700,
            letterSpacing: -1.7,
            whiteSpace: "nowrap",
          }}
        >
          {writtenParts.before}
          <span style={{ color: colors.green }}>{writtenParts.primary}</span>
          {writtenParts.between}
          <span style={{ color: colors.greenHover }}>
            {writtenParts.secondary}
          </span>
          {writtenParts.after}
        </div>
      </Interactive.Div>

      <svg
        width="640"
        height="148"
        viewBox="0 0 640 148"
        style={{
          position: "absolute",
          left: 220,
          top: top + 112,
          opacity: connector,
        }}
      >
        <path
          d="M248 12 C248 70 296 76 320 128"
          fill="none"
          stroke={colors.green}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="172"
          strokeDashoffset={172 * (1 - connector)}
          opacity="0.7"
        />
        <path
          d="M364 12 C364 70 344 76 320 128"
          fill="none"
          stroke={colors.green}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="154"
          strokeDashoffset={154 * (1 - connector)}
          opacity="0.7"
        />
        <path
          d="M309 116 L320 130 L331 116"
          fill="none"
          stroke={colors.greenHover}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <Interactive.Div
        name="Natural spoken form"
        style={{
          position: "absolute",
          left: 220,
          top: top + 265,
          width: 640,
          color: colors.ink,
          fontFamily: SANS,
          textAlign: "center",
          opacity: spoken,
          translate: `0px ${(1 - spoken) * 12}px`,
        }}
      >
        <div
          style={{
            marginBottom: 20,
            color: colors.greenHover,
            fontSize: 21,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: 3.5,
          }}
        >
          SPOKEN
        </div>
        <div
          style={{
            fontSize: 48,
            lineHeight: 1.18,
            fontWeight: 700,
            letterSpacing: -1.7,
            whiteSpace: "nowrap",
          }}
        >
          {spokenParts.before}
          <span style={{ color: colors.green }}>{spokenParts.primary}</span>
          {spokenParts.between}
          <span style={{ color: colors.greenHover }}>
            {spokenParts.secondary}
          </span>
          {spokenParts.after}
        </div>
      </Interactive.Div>
    </Interactive.Div>
  );
};

type WordCompressionRailProps = {
  readonly frame: number;
  readonly first: string;
  readonly second: string;
  readonly contraction: string;
  readonly following: string;
};

export const WordCompressionRail: React.FC<WordCompressionRailProps> = ({
  frame,
  first,
  second,
  contraction,
  following,
}) => {
  const enter = editorialProgress(frame, 8, 14);
  const compress = editorialProgress(frame, 16, 31);
  const contractionReveal = editorialProgress(frame, 29, 39);
  const followingReveal = editorialProgress(frame, 37, 45);

  return (
    <Interactive.Div
      name="Connected speech word compression rail"
      style={{ position: "absolute", inset: 0 }}
    >
      <Interactive.Div
        name={`${first} grammatical block`}
        style={{
          position: "absolute",
          left: 220,
          top: 820,
          width: 220,
          height: 104,
          border: `2px solid ${colors.green}`,
          backgroundColor: colors.greenSoft,
          color: colors.greenHover,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: SANS,
          fontSize: 40,
          fontWeight: 800,
          letterSpacing: 0.6,
          opacity: enter * (1 - contractionReveal),
          translate: `${compress * 58}px 0px`,
        }}
      >
        {first}
      </Interactive.Div>
      <Interactive.Div
        name="Grammatical plus sign"
        style={{
          position: "absolute",
          left: 515,
          top: 850,
          width: 50,
          color: colors.inkSoft,
          fontFamily: SANS,
          fontSize: 42,
          lineHeight: 1,
          fontWeight: 700,
          textAlign: "center",
          opacity: enter * (1 - compress) * (1 - contractionReveal),
        }}
      >
        +
      </Interactive.Div>
      <Interactive.Div
        name={`${second} grammatical block`}
        style={{
          position: "absolute",
          left: 670,
          top: 820,
          width: 190,
          height: 104,
          border: `2px solid ${colors.green}`,
          backgroundColor: colors.greenSoft,
          color: colors.greenHover,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: SANS,
          fontSize: 40,
          fontWeight: 800,
          letterSpacing: 0.6,
          opacity: enter * (1 - contractionReveal),
          translate: `${compress * -176}px 0px`,
        }}
      >
        {second}
      </Interactive.Div>

      <Interactive.Div
        name="Compressed spoken contraction block"
        style={{
          position: "absolute",
          left: 278,
          top: 820,
          width: 292,
          height: 104,
          border: `2px solid ${colors.greenHover}`,
          backgroundColor: colors.green,
          color: colors.primaryForeground,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: SANS,
          fontSize: 42,
          fontWeight: 800,
          letterSpacing: 0.5,
          opacity: contractionReveal,
          scale: 0.96 + contractionReveal * 0.04,
        }}
      >
        {contraction}
      </Interactive.Div>
      <Interactive.Div
        name="Following connected word block"
        style={{
          position: "absolute",
          left: 590,
          top: 820,
          width: 190,
          height: 104,
          borderTop: `2px solid ${colors.greenHover}`,
          borderBottom: `2px solid ${colors.greenHover}`,
          color: colors.greenHover,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: SANS,
          fontSize: 42,
          fontWeight: 800,
          letterSpacing: 0.5,
          opacity: followingReveal,
          translate: `${(1 - followingReveal) * 28}px 0px`,
        }}
      >
        {following}
      </Interactive.Div>
    </Interactive.Div>
  );
};
