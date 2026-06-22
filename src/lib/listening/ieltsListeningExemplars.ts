import type { PartId } from "@/lib/exercises/types";

// One representative IELTS Listening example per task type, in the authentic IELTS
// format (with a short tapescript so the model sees how the answers are spoken).
// Injected into the generation prompt so generated tasks match the real format
// and the rules that make them valid — above all that completion answers are
// spoken VERBATIM and that MC questions have exactly one defensible answer. The
// model is told to copy the FORMAT and write a brand-new recording on a DIFFERENT
// topic, never to copy this content. Mirrors the reading/speaking exemplars.

export const IELTS_LISTENING_EXEMPLARS: Partial<Record<PartId, string>> = {
  ielts_listening_completion: [
    "RECORDING (Section 1 style — an everyday transactional conversation; here shortened):",
    'Agent: "Good morning, Greenfield Sports Centre, how can I help?"',
    'Caller: "Hi, I\'d like to book the badminton court for Saturday."',
    'Agent: "Of course. Courts are ten pounds an hour, though members pay only six."',
    'Caller: "I\'m not a member yet. Can I hire rackets too?"',
    'Agent: "Yes, rackets are two pounds each, and we ask for a deposit of twenty pounds."',
    "ITEMS (note/form completion; each answer is heard VERBATIM; NO MORE THAN TWO WORDS AND/OR A NUMBER):",
    '- textBefore: "Court hire for non-members: £", textAfter: "per hour", answer: "ten"',
    '- textBefore: "Racket hire: £", textAfter: "each", answer: "two"',
    '- textBefore: "Deposit required: £", textAfter: "", answer: "twenty"',
    "RULE shown here: every answer is spoken verbatim in the recording; answers are numbers or short noun phrases; the recording often states a DISTRACTOR figure (here the £6 member price) so the listener must catch the right one. Write 10 items for a full task.",
  ].join("\n"),

  ielts_listening_mcq: [
    "RECORDING (Section 3 style — an academic discussion between two speakers; here shortened):",
    'Tutor: "So how did the field survey go?"',
    'Student: "Honestly, collecting the data was fine — it was writing up the results that I found hardest. There was just so much of it."',
    'Tutor: "That\'s common. Did the analysis software help?"',
    'Student: "It did, once I\'d learned it — though that took longer than I expected."',
    "QUESTION (exactly one defensible answer):",
    '- question: "What did the student find most difficult about the project?"',
    '  options: ["Collecting the data", "Writing up the results", "Learning the software"]',
    '  correctAnswer: "Writing up the results"',
    "RULE shown here: the answer is PARAPHRASED, not quoted verbatim ('writing up the results ... I found hardest'); every distractor is mentioned in the recording but explicitly NOT the answer (data collection 'was fine'; the software difficulty is secondary). Exactly one option is supported. Write 6 questions for a full task; vary the position of the correct option.",
  ].join("\n"),
};

/**
 * The exemplar block appended to an IELTS listening generation prompt. Returns ""
 * for parts without an exemplar so callers can append unconditionally.
 */
export function ieltsListeningExemplarBlock(part: PartId): string {
  const exemplar = IELTS_LISTENING_EXEMPLARS[part];
  if (!exemplar) return "";
  return [
    "",
    "Here is ONE real IELTS example of this exact task type. Copy its FORMAT, register, rules, and item counts — but write a COMPLETELY NEW recording on a DIFFERENT topic. Do not reuse its topic, wording, or content.",
    "--- BEGIN EXAMPLE ---",
    exemplar,
    "--- END EXAMPLE ---",
  ].join("\n");
}
