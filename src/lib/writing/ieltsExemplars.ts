import type { Exam, PartId } from "@/lib/exercises/types";

// One representative IELTS Writing task brief per task type, in the authentic
// IELTS format. Injected into the generation prompt so generated IELTS tasks
// match the real task FORMAT, instruction style, and structure — the model is
// told to write a brand-new task on a DIFFERENT topic, never to copy the
// example. Mirrors the speaking gold-exemplar approach (src/lib/speaking).
//
// Keyed by `${exam}_${part}`. The Academic Task 1 (chart) exemplar is added
// alongside the chart task in Phase C (U8).

const IELTS_WRITING_EXEMPLARS: Record<string, string> = {
  IELTS_A_writing_part1: [
    "Task type: Academic Writing Task 1 — describe visual data (at least 150 words).",
    "Example task instruction:",
    '"The chart below shows the percentage of households in owned and rented accommodation in one country between 1961 and 2011. Summarise the information by selecting and reporting the main features, and make comparisons where relevant."',
    "Example chartSpec (a chart with a clear, describable trend):",
    "- chartType: line",
    "- title: 'Households in owned vs rented accommodation, 1961-2011'",
    "- categories: ['1961','1971','1981','1991','2001','2011']",
    "- series: [{ name: 'Owned', values: [42,49,58,66,69,64] }, { name: 'Rented', values: [58,51,42,34,31,36] }]",
    "- unit: '%'",
    "Note: a one-sentence instruction plus a chart whose data is internally consistent (each series has one value per year) and has describable features (one rises then dips, one mirrors it, they cross).",
  ].join("\n"),
  IELTS_GT_writing_part1: [
    "Task type: General Training Writing Task 1 — a letter (at least 150 words).",
    "Example task brief:",
    '"You recently did a training course at work. Your manager has asked for your feedback on the course. Write a letter to your manager. In your letter:',
    "- explain why you took the course",
    "- describe what you learned",
    '- suggest how the course could be improved."',
    'The candidate is told how to begin, e.g. "Begin your letter \'Dear ...,\'".',
    "Note: a real-world situation plus EXACTLY THREE bullet points the candidate must cover. The required tone (formal, semi-formal, or informal) follows from who the letter is addressed to.",
  ].join("\n"),
  IELTS_GT_writing_part2: [
    "Task type: General Training Writing Task 2 — an essay (at least 250 words).",
    "Example task brief:",
    '"Some people believe that children should be allowed to stay at home and play until they are six or seven years old. Others believe that it is important for young children to go to school as soon as possible. What do you think are the advantages and disadvantages of both views?"',
    "Note: a proposition plus a clear essay question of a standard IELTS type (discuss both views / advantages-disadvantages / agree-disagree / problem-solution). Everyday topic; the candidate gives reasons and examples from their own experience.",
  ].join("\n"),
  IELTS_A_writing_part2: [
    "Task type: Academic Writing Task 2 — an essay (at least 250 words).",
    "Example task brief:",
    '"In many countries, the amount of crime committed by teenagers is increasing. What are the causes of this, and what measures can be taken to reduce it?"',
    "Note: a proposition plus a clear essay question of a standard IELTS type (discuss both views / causes-solutions / agree-disagree / advantages-disadvantages). Academic, often global or abstract topic; formal register; the candidate gives reasons and relevant examples.",
  ].join("\n"),
};

/**
 * A reference block for an IELTS writing task, or "" when there is no exemplar
 * for that exam+part (e.g. Academic Task 1 until Phase C, or non-IELTS exams).
 */
export function ieltsWritingExemplarBlock(exam: Exam, part: PartId): string {
  const exemplar = IELTS_WRITING_EXEMPLARS[`${exam}_${part}`];
  if (!exemplar) return "";
  return [
    "",
    "Here is a real IELTS task of this type, for reference:",
    exemplar,
    "Copy the FORMAT, instruction style, and structure of this example, but write a COMPLETELY NEW task on a DIFFERENT topic. Do not reuse the example's situation, topic, or wording.",
    "",
  ].join("\n");
}
