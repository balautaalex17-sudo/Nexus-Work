import { z } from "zod";

export const grammarShortSchema = z.object({
  level: z.string().min(1),
  hookLead: z.string().min(1),
  hookPayoff: z.string().min(1),
  wrongAnswer: z.string().min(1),
  correctAnswer: z.string().min(1),
  blankCapture: z.string().min(1),
  selectedCapture: z.string().min(1),
  reviewCapture: z.string().min(1),
  mistakeCapture: z.string().min(1),
});

export type GrammarShortProps = z.infer<typeof grammarShortSchema>;

export const hadIKnownDefaults: GrammarShortProps = {
  level: "C1 USE OF ENGLISH",
  hookLead: "I knew this rule.",
  hookPayoff: "I still got it wrong.",
  wrongAnswer: "would study",
  correctAnswer: "would have studied",
  blankCapture: "ui/nexas-had-i-known-blank.png",
  selectedCapture: "ui/nexas-had-i-known-selected.png",
  reviewCapture: "ui/nexas-had-i-known-review.png",
  mistakeCapture: "ui/nexas-had-i-known-mistake-detail.png",
};
