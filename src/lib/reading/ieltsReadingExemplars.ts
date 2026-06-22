import type { PartId } from "@/lib/exercises/types";

// One representative IELTS Reading example per task type, in the authentic IELTS
// format. Each is injected into the generation prompt so generated tasks match
// the real format, register, and the rules that make each task type valid (above
// all the True/False/Not Given distinction). The model is told to copy the FORMAT
// and write a brand-new passage on a DIFFERENT topic, never to copy this content.
// Mirrors the speaking/writing exemplar approach, applied app-side for IELTS
// Reading. Academic vs General Training differ only by passage genre (handled in
// the prompt), not by exemplar — these ground the task SHAPE.

export const IELTS_READING_EXEMPLARS: Partial<Record<PartId, string>> = {
  ielts_reading_tfng: [
    "PASSAGE (one continuous factual/academic passage; here shortened to ~130 words — write a FULL-length one):",
    '"The common octopus has long fascinated marine biologists. Unlike most invertebrates, it has a highly developed nervous system, with around two-thirds of its neurons located in its arms rather than its brain. This distribution gives each arm a degree of independent control: an arm can explore a crevice or seize food even while the central brain is occupied elsewhere. Researchers have also watched octopuses solve simple problems, such as unscrewing a jar to reach a crab inside, and have noted that individuals differ in how quickly they learn. Whether this variation reflects genuine differences in intelligence or merely differences in motivation is still debated."',
    "STATEMENTS (in the order the relevant information appears), each with its keyed verdict and WHY:",
    '1. "Most of an octopus\'s neurons are in its brain." -> False (the passage states two-thirds are in the arms, directly contradicting it).',
    '2. "An octopus\'s arm can act without instruction from the central brain." -> True (the passage states each arm has a degree of independent control).',
    '3. "Octopuses live longer than most other invertebrates." -> Not Given (the passage never mentions their lifespan, so you cannot decide).',
    '4. "Scientists agree on why octopuses differ in learning speed." -> False (the passage says this is still debated).',
    "RULE shown here: True = the passage supports it (paraphrased, never copied verbatim); False = the passage directly contradicts it; Not Given = the passage is simply silent. The False-vs-Not-Given line is the key skill — #1/#4 are contradicted, #3 is merely absent. Use ONLY True/False/Not Given, never Yes/No. Balance the key (some of each).",
  ].join("\n"),

  ielts_reading_headings: [
    "PARAGRAPHS (each a self-contained section with ONE main idea; here 2 shown — write 6):",
    'p1: "The earliest public libraries were not free. In nineteenth-century Britain most so-called libraries charged a subscription, putting them beyond the reach of working families. Only with the Public Libraries Act did ratepayer-funded, genuinely free lending begin."',
    'p2: "For most of their history, libraries were judged by the size of their collections. Today, however, many report that their busiest areas are not the shelves but the meeting rooms, study desks and free internet terminals — the building as a community hub rather than a book store."',
    "HEADING BANK (more headings than paragraphs, so distractors exist; roman-numeral ids):",
    "i. The shift from collection to community space   (correct for p2)",
    "ii. How libraries became free to use              (correct for p1)",
    "iii. The decline of the printed book               (distractor — fits no paragraph's main idea)",
    "iv. Paying for libraries through local taxes       (distractor — only a detail of p1, not its main point)",
    "correctHeading: p1 -> ii, p2 -> i.",
    "RULE shown here: each correct heading SUMMARISES the whole paragraph (not a minor detail); no two paragraphs share a heading; at least two headings are plausible distractors that match no paragraph's main idea.",
  ].join("\n"),

  ielts_reading_completion: [
    "PASSAGE (factual/academic; here ~110 words — write a full-length one):",
    '"The Eden Project in Cornwall was built inside a disused china-clay pit. Its two vast enclosures, known as biomes, are covered not in glass but in a lightweight plastic called ETFE, which weighs far less and lets through more ultraviolet light. The larger biome recreates a humid tropical climate and houses more than a thousand plant species, while the smaller one reproduces a warm Mediterranean environment."',
    "wordLimit: 2",
    "ITEMS (note/summary completion, in passage order; each answer appears VERBATIM in the passage and is within the word limit):",
    '- textBefore: "The Eden Project was built in a former", textAfter: "pit.", answer: "china-clay"',
    '- textBefore: "The biomes are covered with a plastic called", textAfter: ", not glass.", answer: "ETFE"',
    '- textBefore: "The larger biome holds over a thousand", textAfter: ".", answer: "plant species"',
    "RULE shown here: every answer is the EXACT word(s) lifted from the passage, within the stated word limit; choose distinctive content words (names, terms, materials), never function words; the answer must NOT appear in that item's own textBefore/textAfter.",
  ].join("\n"),
};

/**
 * The exemplar block appended to an IELTS reading generation prompt. Returns ""
 * for parts without an exemplar so callers can append unconditionally.
 */
export function ieltsReadingExemplarBlock(part: PartId): string {
  const exemplar = IELTS_READING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Here is ONE real IELTS example of this exact task type. Copy its FORMAT, register, rules, and item counts — but write a COMPLETELY NEW passage on a DIFFERENT topic. Do not reuse its topic, wording, or content.",
    "--- BEGIN EXAMPLE ---",
    exemplar,
    "--- END EXAMPLE ---",
  ].join("\n");
}
