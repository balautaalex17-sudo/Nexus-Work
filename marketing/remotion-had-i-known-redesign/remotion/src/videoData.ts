import { z } from "zod";

export const grammarShortSchema = z.object({
  level: z.string().min(1),
  hookLead: z.string().min(1),
  hookPayoff: z.string().min(1),
  question: z.string().min(1),
  options: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
  studentPick: z.number().int().min(0).max(2),
  correctPick: z.number().int().min(0).max(2),
  mistake: z.string().min(1),
  weakSkill: z.string().min(1),
  pattern: z.string().min(1),
  explanation: z.string().min(1),
  recommendation: z.string().min(1),
});

export type GrammarShortProps = z.infer<typeof grammarShortSchema>;

export const hadIKnownDefaults: GrammarShortProps = {
  level: "C1 USE OF ENGLISH",
  hookLead: "I knew this C1 rule.",
  hookPayoff: "I still lost the point.",
  question: "Had I known the exam was today, I ___ last night.",
  options: ["would study", "would have studied", "studied"],
  studentPick: 0,
  correctPick: 1,
  mistake: "Conditional inversion",
  weakSkill: "Third conditional · past result",
  pattern: "Had I known = If I had known",
  explanation: "Past result → would have + V3",
  recommendation: "3 targeted transformations",
};
