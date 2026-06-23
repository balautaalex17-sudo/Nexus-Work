import type { PartId } from "@/lib/exercises/types";

// One representative TOEFL iBT example per task type, injected into the generation
// prompt to ground the FORMAT (the model copies the format/register/structure but
// writes a new item on a different topic). Same pattern as the IELTS/DELE/DELF
// exemplar modules; spans all four TOEFL skills in one file since TOEFL is the
// only consumer. Writing exemplars are keyed by the shared writing_part1/part2
// slugs and are only injected for the TOEFL exam (buildPrompt gates on exam).

const EXEMPLARS: Partial<Record<PartId, string>> = {
  toefl_reading_mcq: `PASSAGE (excerpt): "The transition to agriculture, often called the Neolithic Revolution, was long viewed as an unambiguous advance. Yet skeletal evidence complicates this picture. Early farming communities show higher rates of dental disease and shorter average stature than the foraging populations that preceded them, suggesting that a narrower, carbohydrate-heavy diet carried real costs..."
Q (factual): According to the passage, skeletal evidence from early farming communities indicates
  A. taller average stature than foragers
  B. higher rates of dental disease  ← correct
  C. a more varied diet
  D. lower rates of injury
Q (vocabulary-in-context): The word "unambiguous" in the passage is closest in meaning to
  A. clear  ← correct   B. recent   C. gradual   D. disputed
(10 questions total: factual, negative-factual, inference, rhetorical-purpose, vocabulary.)`,

  toefl_listening_mcq: `LECTURE (professor, excerpt): "So last time we talked about how bees communicate direction through the waggle dance. Today I want to complicate that a little, because it turns out distance is encoded too — in the *duration* of the waggle, not the angle. And here's the surprising part: different bee species seem to use different 'dialects'..."
Q (gist-content): What is the lecture mainly about?
  A. How the duration of the waggle dance encodes distance  ← correct
  B. Why bees prefer certain flowers   C. The history of beekeeping   D. How bees defend a hive
Q (function): Why does the professor say "here's the surprising part"?
  A. To signal a point that contradicts a common assumption  ← correct ...
(6 questions: gist-content, gist-purpose, detail, function, attitude, inference.)`,

  // TOEFL integrated writing — keyed by the shared writing_part1 slug.
  writing_part1: `READING (excerpt, ~250 words, three points): "Communities should adopt a four-day work week. First, it raises productivity, as rested employees focus better. Second, it cuts commuting emissions by 20%. Third, it improves retention, since workers value the extra time off."
LECTURE (professor, challenges each point): "These arguments sound appealing, but the evidence is weaker than it seems. Productivity gains in trial studies mostly came from cutting unproductive meetings — changes that work any week length. On emissions, employees often run more errands on the extra day, offsetting the commuting savings. And retention rose only where pay was held constant; firms that cut pay saw turnover *increase*."
relations: each of the reading's three points is CHALLENGED by a matching lecture point.
RESPONSE TASK: summarise how the lecture casts doubt on the reading (150-225 words, no personal opinion).`,

  // TOEFL Writing for an Academic Discussion — keyed by the shared writing_part2 slug.
  writing_part2: `PROFESSOR (course: Sociology 210): "We've been discussing how cities should fund public transit. Some argue fares should be free; others say riders should pay. Before our next class, post your view: should public transit be free for all riders? Why or why not?"
STUDENT 1 (Marco): "I think it should be free. Transit is a public good like libraries — charging fares just discourages the people who need it most."
STUDENT 2 (Priya): "I disagree. Free transit sounds nice but the money has to come from somewhere, and underfunded free systems end up unreliable."
TASK: write your own ~100-word contribution engaging with the professor's question and both students.`,

  toefl_speaking_independent: `PROMPT: "Some students prefer to take courses that are graded pass/fail, while others prefer courses graded with letter grades. Which do you think is better for learning, and why? Use specific reasons and examples to support your answer."
(One clear opinion/preference question answerable from personal experience in ~45 seconds. No sub-questions, no sample answer.)`,

  toefl_speaking_integrated: `READING (excerpt, ~150 words, two points): "The university plans to replace its printed course catalog with an online-only version. The change will save printing costs, and an online catalog can be updated instantly when courses change."
LECTURE (a student reacts, excerpt): "I actually don't think this is a good idea. Sure, they'll save on printing, but they're adding new costs — they'll have to pay someone to maintain the website constantly. And 'instant updates' cut both ways: last year a room change was posted online at the last minute and half the class missed it. With print, at least the information was stable."
relations: the lecture CHALLENGES each of the reading's two points.
TASK: explain how the speaker's opinion relates to the plan described in the reading (~60 seconds).`,
};

/** The exemplar block for a TOEFL part, or "" when none exists. */
export function toeflExemplarBlock(part: PartId): string {
  const ex = EXEMPLARS[part];
  if (!ex) return "";
  return `\n\nHere is ONE authentic example of this TOEFL task type. Copy its FORMAT, register, and structure exactly, but write a COMPLETELY NEW item on a different topic:\n${ex}\n`;
}
