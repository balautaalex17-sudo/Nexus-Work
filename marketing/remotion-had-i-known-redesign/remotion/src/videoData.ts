import { z } from "zod";

export const grammarShortSchema = z.object({
  level: z.string().min(1),
  hook: z.string().min(1),
  questionLead: z.string().min(1),
  questionTail: z.string().min(1),
  options: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
  studentPick: z.number().int().min(0).max(2),
  correctPick: z.number().int().min(0).max(2),
  invertedClause: z.string().min(1),
  expandedClause: z.string().min(1),
  resultFormula: z.string().min(1),
  analysis: z.string().min(1),
  weakSkill: z.string().min(1),
  nextPracticeCount: z.number().int().positive(),
});

export type GrammarShortProps = z.infer<typeof grammarShortSchema>;

export const hadIKnownDefaults: GrammarShortProps = {
  level: "C1 TRANSFORMATION",
  hook: "I LOST THIS C1 MARK.",
  questionLead: "Had I known the exam was today,",
  questionTail: "last night.",
  options: ["would study", "would have studied", "studied"],
  studentPick: 0,
  correctPick: 1,
  invertedClause: "Had I known",
  expandedClause: "If I had known",
  resultFormula: "would have + V3",
  analysis: "Result tense mismatch",
  weakSkill: "Third conditional inversion",
  nextPracticeCount: 3,
};
