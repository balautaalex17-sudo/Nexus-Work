import type { PartId } from "@/lib/exercises/types";

// One representative IELTS Speaking example per part, in the authentic IELTS task
// FORMAT (sourced from publicly published IELTS Speaking practice tests). Each is
// injected into the generation prompt so generated seeds match the real task
// shape, register, and structure — the model is told to write a brand-new task on
// a DIFFERENT topic, never to copy the example's content. Mirrors the Cambridge
// speaking exemplars in lib/speaking/exemplars.ts, applied to the IELTS 3-part
// structure (introduction & interview / cue-card long turn / two-way discussion).

export const IELTS_SPEAKING_EXEMPLARS: Partial<Record<PartId, string>> = {
  ielts_speaking_part1: [
    "topic: home / accommodation (a familiar, personal area)",
    'openingQuestion (after ID check): "Let\'s talk about where you live. Do you live in a house or a flat?"',
    "questionThemes the examiner explores, with example questions per theme:",
    '- your home: "What do you like about the place where you live?" / "Is there anything you would like to change about your home?"',
    '- your area: "What kind of place is it?" / "Would you recommend it to a tourist? (Why?)"',
    '- daily routine: "What time of day do you most enjoy at home? (Why?)"',
    "Note: 3-4 familiar everyday topics; short personal questions; the examiner moves topic to topic, asking the candidate to give reasons.",
  ].join("\n"),

  ielts_speaking_part2: [
    'topicCard: "Describe a skill you would like to learn."',
    "bulletPrompts (the 'You should say:' lines on the card — 3 to 4 short noun-phrase prompts):",
    "- what the skill is",
    "- why you would like to learn it",
    "- how you would learn it",
    "- and explain how this skill would be useful to you",
    'roundOffQuestion (one short follow-up after the long turn): "Is this a skill that many people in your country have?"',
    "Note: a single cue card the candidate speaks on UNINTERRUPTED for 1-2 minutes; the bullets are short prompts, the last one usually starts 'and explain ...'; ONE short rounding-off question follows. No photos.",
  ].join("\n"),

  ielts_speaking_part3: [
    'openingQuestion (abstract, linked to the Part 2 topic of skills/learning): "Why do you think some people find it hard to learn new skills as adults?"',
    "questionThemes with example discussion questions (broader and more abstract than Part 1):",
    '- learning and age: "Do you think it is ever too late to learn something new? (Why?)"',
    '- education vs experience: "Which is more important for learning a skill, formal classes or practice?"',
    '- technology and learning: "How has technology changed the way people learn new skills?"',
    '- society: "Should governments do more to help adults retrain for new jobs? (Why?)"',
    "Note: a two-way discussion of abstract, opinion-led questions linked to the Part 2 topic; the examiner asks the candidate to analyse, compare, speculate, and justify a view at length.",
  ].join("\n"),
};

/**
 * The exemplar block appended to an IELTS speaking generation prompt. Returns ""
 * for parts without an exemplar so callers can append unconditionally.
 */
export function ieltsSpeakingExemplarBlock(part: PartId): string {
  const exemplar = IELTS_SPEAKING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Here is ONE real IELTS example of this exact part. Copy its FORMAT, register, structure, and prompt counts — but write a COMPLETELY NEW task on a DIFFERENT topic. Do not reuse its topic, wording, or content.",
    "--- BEGIN EXAMPLE ---",
    exemplar,
    "--- END EXAMPLE ---",
  ].join("\n");
}
