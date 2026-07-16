import type { ArticleBlock, ArticleQuestion } from "@/lib/teaching/feedTypes";
import type { ArticleLevelProfile } from "@/lib/teaching/articleProfiles";

export interface ArticleDraft {
  title: string;
  paragraphs: string[];
  blocks: ArticleBlock[];
  questions: ArticleQuestion[];
}

export interface ArticleDraftValidation {
  wordCount: number;
  averageSentenceWords: number;
  issues: string[];
}

const LANGUAGE_WORDS: Record<string, Set<string>> = {
  en: new Set("the and is are was were to of in that with for on as this from by it its but or not have has had they their which can will would".split(" ")),
  es: new Set("el la los las y es son fue fueron de del en que con para por como este esta desde pero o no ha han había ellos su sus cual puede".split(" ")),
  fr: new Set("le la les et est sont était étaient de des du en que avec pour par comme ce cette depuis mais ou ne pas a ont ils leur leurs peut".split(" ")),
  de: new Set("der die das den dem und ist sind war waren zu von in dass mit für auf als diese dieser aus aber oder nicht hat haben sie ihr ihre kann".split(" ")),
};

export function articleWords(text: string): string[] {
  return text.match(/[\p{L}\p{M}]+(?:[’'\-][\p{L}\p{M}]+)*/gu) ?? [];
}

function sentenceWordCounts(text: string): number[] {
  return text
    .split(/(?<=[.!?])\s+/u)
    .map((sentence) => articleWords(sentence).length)
    .filter((count) => count >= 2);
}

function duplicateSentenceRatio(text: string): number {
  const sentences = text
    .split(/(?<=[.!?])\s+/u)
    .map((sentence) => articleWords(sentence.toLowerCase()).join(" "))
    .filter((sentence) => sentence.split(" ").length >= 8);
  if (sentences.length === 0) return 0;
  return 1 - new Set(sentences).size / sentences.length;
}

function likelyRequestedLanguage(text: string, requested: string): boolean {
  const requestedWords = LANGUAGE_WORDS[requested];
  if (!requestedWords) return true;
  const words = articleWords(text.toLowerCase());
  if (words.length < 80) return true;
  const scores = Object.fromEntries(
    Object.entries(LANGUAGE_WORDS).map(([code, signals]) => [
      code,
      words.reduce((score, word) => score + (signals.has(word) ? 1 : 0), 0),
    ]),
  ) as Record<string, number>;
  const requestedScore = scores[requested] ?? 0;
  const strongestOther = Math.max(0, ...Object.entries(scores).filter(([code]) => code !== requested).map(([, score]) => score));
  return requestedScore >= 4 && requestedScore >= strongestOther * 0.8;
}

export function validateArticleDraft(
  draft: ArticleDraft,
  profile: ArticleLevelProfile,
  language: string,
): ArticleDraftValidation {
  const issues: string[] = [];
  const text = draft.paragraphs.join("\n");
  const words = articleWords(text);
  const sentenceCounts = sentenceWordCounts(text);
  const averageSentenceWords =
    sentenceCounts.length > 0
      ? sentenceCounts.reduce((sum, count) => sum + count, 0) / sentenceCounts.length
      : 0;

  // The product bands are approximate. A narrow tolerance avoids discarding a
  // complete draft over a handful of words while still rejecting material drift.
  const acceptedMin = Math.floor(profile.minWords * 0.95);
  const acceptedMax = Math.ceil(profile.maxWords * 1.07);
  if (words.length < acceptedMin) {
    issues.push(`Article is too short: ${words.length} words; target minimum is ${profile.minWords}.`);
  }
  if (words.length > acceptedMax) {
    issues.push(`Article is too long: ${words.length} words; target maximum is ${profile.maxWords}.`);
  }
  const paragraphCount = draft.blocks.filter((block) => block.t === "p").length;
  const headingCount = draft.blocks.filter((block) => block.t === "h2").length;
  if (paragraphCount < profile.minParagraphs) {
    issues.push(`Article needs at least ${profile.minParagraphs} substantive paragraphs; found ${paragraphCount}.`);
  }
  if (headingCount < profile.minHeadings) {
    issues.push(`Article needs at least ${profile.minHeadings} meaningful section headings; found ${headingCount}.`);
  }
  if (draft.questions.length !== profile.questionCount) {
    issues.push(`Expected ${profile.questionCount} comprehension questions; found ${draft.questions.length}.`);
  }
  if (draft.questions.some((question) => !question.question.trim() || !question.answer.trim())) {
    issues.push("Every comprehension question needs a complete question and answer.");
  }
  const uniqueQuestions = new Set(draft.questions.map((question) => question.question.toLowerCase().trim()));
  if (uniqueQuestions.size !== draft.questions.length) issues.push("Comprehension questions repeat.");
  if (duplicateSentenceRatio(text) > 0.04) issues.push("Article repeats full sentences or padded ideas.");
  if (!likelyRequestedLanguage(`${draft.title}\n${text}`, language)) {
    issues.push(`Article does not appear to be written primarily in requested language ${language}.`);
  }
  if ((profile.level === "A1" || profile.level === "A2") && averageSentenceWords > profile.sentenceWords.max + 2) {
    issues.push(`Sentence complexity is too high for ${profile.level}: average is ${averageSentenceWords.toFixed(1)} words.`);
  }
  if ((profile.level === "C1" || profile.level === "C2") && averageSentenceWords < profile.sentenceWords.min - 2) {
    issues.push(`Sentence complexity is too low for ${profile.level}: average is ${averageSentenceWords.toFixed(1)} words.`);
  }
  const finalParagraph = [...draft.blocks].reverse().find((block) => block.t === "p");
  if (!finalParagraph || articleWords(finalParagraph.text).length < (profile.level === "A1" ? 18 : 30)) {
    issues.push("Article does not end with a complete, substantive conclusion.");
  }

  return { wordCount: words.length, averageSentenceWords, issues };
}
