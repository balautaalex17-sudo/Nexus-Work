import type { PartId } from "@/lib/exercises/types";

// One real Cambridge B2 First (FCE) Speaking example per part, sourced from a
// full published FCE Speaking test (test-english.com Exam 1) and the engxam
// Part 3 handbook (the mind-map prompts there are in text, not an image). Each
// is injected into the generation prompt so generated seeds match the authentic
// task FORMAT, register, and structure — the model is told to write a brand-new
// task on a DIFFERENT topic, never to copy the example's content. This mirrors
// the gold-exemplar approach used for the written/listening parts in the
// active/cambridge-bakeoff harness, now applied app-side for Speaking.

export const SPEAKING_EXEMPLARS: Partial<Record<PartId, string>> = {
  speaking_part1: [
    "Opening question (after greetings): \"Where are you from?\"",
    "Question themes the examiner explores, with example questions per theme:",
    "- weekends: \"What's your favourite thing to do at weekends? (Why?)\" / \"Do you do any exercise at weekends? (What do you do?)\"",
    "- hobbies and interests: \"Tell us about a film you've recently watched.\" / \"Do you prefer to spend time on your own or with other people? (Why?)\"",
    "- daily life: \"How much do you use the internet during the week? (Why?)\" / \"Do you like cooking? (What sort of things do you cook?)\"",
    "- future plans: \"Are you going to do anything special next weekend? (What?)\"",
    "Note: short, personal, everyday questions; the examiner reacts to the last answer then asks the next.",
  ].join("\n"),

  speaking_part2: [
    "theme: people working in different jobs (two contrasting jobs)",
    "longTurnInstruction: \"I'd like you to compare the photographs, and say what you think people enjoy in these jobs.\"",
    "followUpQuestion: \"Do you think enjoying your job is important? (Why? / Why not?)\"",
    "imagePrompts (two contrasting everyday scenes on the theme):",
    "- \"A friendly healthcare worker talking with a young child patient in a bright clinic.\"",
    "- \"A businessperson studying financial data on several computer screens in an office.\"",
    "Note: the two photos contrast on one everyday theme; the instruction asks to COMPARE plus answer a 'what/why' question.",
  ].join("\n"),

  speaking_part3: [
    "centralQuestion: \"Is it easy to eat healthily these days?\"",
    "collaborativeInstruction: \"Here are some things that affect how easily people can eat healthily. Talk to each other about how each of these affects eating healthily.\"",
    "prompts (exactly five short ideas around the central question):",
    "- knowing which foods are healthy",
    "- having time to cook",
    "- food advertising",
    "- the cost of healthy food",
    "- eating the same as friends",
    "decisionQuestion: \"Now decide which two of these make it hardest to eat healthily.\"",
    "Note: a central discussion question + five short prompt phrases; after ~2 minutes the examiner asks the pair to decide. There is no right answer — it tests collaborative discussion.",
  ].join("\n"),

  speaking_part4: [
    "openingQuestion: \"Do you think schools should make students' mental health one of their priorities? (Why? / Why not?)\"",
    "questionThemes with example discussion questions (broader, more abstract than Part 1, related to the Part 3 topic of school well-being):",
    "- arts vs academics: \"How important are arts and sports in the school curriculum compared with traditional academic subjects?\"",
    "- personal reflection: \"Thinking about your own school experience, what one thing would you change to improve student well-being?\"",
    "- school nutrition: \"Do you think changes in school meals are necessary? (Why? / Why not?)\"",
    "- school rules: \"Should students be allowed to use mobile phones at school?\"",
    "- working conditions: \"Do you think teachers have good working conditions in your country?\"",
    "Note: open, opinion-led questions the examiner asks one at a time, inviting the candidate to develop and justify a view.",
  ].join("\n"),
};

/**
 * The exemplar block appended to a speaking generation prompt. Returns "" for
 * parts without an exemplar so callers can append unconditionally.
 */
export function speakingExemplarBlock(part: PartId): string {
  const exemplar = SPEAKING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Here is ONE real Cambridge example of this exact part. Copy its FORMAT, register, structure, and item counts — but write a COMPLETELY NEW task on a DIFFERENT topic. Do not reuse its topic, wording, or content.",
    "--- BEGIN EXAMPLE ---",
    exemplar,
    "--- END EXAMPLE ---",
  ].join("\n");
}
