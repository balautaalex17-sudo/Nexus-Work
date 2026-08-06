import { z } from "zod";

export const redXFeedbackSchema = z.object({
  wrongAnswer: z.string(),
  correctAnswer: z.string(),
  patternLabel: z.string(),
  nextSkillLabel: z.string(),
  showSafeArea: z.boolean(),
});

export type RedXFeedbackProps = z.infer<typeof redXFeedbackSchema>;

export const redXFeedbackTotalFrames = 306;
