import type { Exam, SpeakingExercise } from "@/lib/exercises/types";

// Build an article-seeded `speaking_part1` exercise (Phase E / KTD2). The existing
// speaking turn loop (Speaking.tsx + speakingOpeningAction/speakingTurnAction)
// runs on ANY SpeakingExercise, so synthesizing a part1 seed makes the examiner a
// warm conversation partner about the just-read article — no changes to the loop.
// Deterministic (no AI call at seed time); the turn model generates natural
// follow-ups from the persona + themes. `exam` only picks the grader's rubric and
// a valid history.exam value (the row is mode='teaching', isolated from analytics).

function firstClause(paragraph: string): string {
  return paragraph.split(/[.!?]/)[0]?.trim() ?? "";
}

export function buildConversationSeed(
  article: { title: string; paragraphs: string[] },
  dueWords: string[],
  exam: Exam,
): SpeakingExercise {
  const title = (article.title || "the story").trim();
  const words = dueWords.map((w) => w.trim()).filter(Boolean).slice(0, 3);
  const keyPoints = article.paragraphs.slice(0, 2).map(firstClause).filter((s) => s.length > 0);

  const wordHint = words.length
    ? ` If it comes up naturally, gently invite the learner to use the words ${words.map((w) => `"${w}"`).join(", ")} — never force them.`
    : "";

  const examinerPersona =
    `You are a warm, curious friend chatting with the learner about a news story they just read titled "${title}". ` +
    `Keep it natural, encouraging and conversational — this is a friendly chat, NOT an exam. Ask short, genuine ` +
    `follow-up questions about their opinion and experience, react to what they say, and keep your turns brief.` +
    wordHint;

  const openingQuestion = `I just read that too — "${title}". What did you find most interesting about it?`;

  const questionThemes = [
    ...keyPoints.map((k) => `their thoughts on: ${k}`),
    "a personal experience or opinion connected to the story",
    ...(words.length ? [`steer gently so they might naturally use: ${words.join(", ")}`] : []),
  ];

  return {
    type: "speaking_part1",
    exam,
    title: `Talk about: ${title}`.slice(0, 110),
    topic: title.slice(0, 110) || "the article",
    examinerPersona,
    openingQuestion,
    questionThemes: questionThemes.length > 0 ? questionThemes : ["their opinion about the story"],
  };
}
