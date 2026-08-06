import { z } from "zod";

export const confusingWordContrastSchema = z.object({
  firstWord: z.string().min(1),
  secondWord: z.string().min(1),
  sharedStem: z.string().min(1),
  contrastingEnding: z.string().min(1),
  firstDefinition: z.string().min(1),
  secondDefinition: z.string().min(1),
  secondDetail: z.string().min(1),
  firstSentenceLead: z.string().min(1),
  firstSentenceTail: z.string().min(1),
  secondSentenceLead: z.string().min(1),
  secondSentenceTail: z.string().min(1),
  firstMeaningLabel: z.string().min(1),
  secondMeaningLabel: z.string().min(1),
  showSafeArea: z.boolean(),
});

export type ConfusingWordContrastProps = z.infer<
  typeof confusingWordContrastSchema
>;

export const confusingWordDurations = {
  hook: 33,
  similarity: 39,
  firstTest: 42,
  firstMeaning: 36,
  secondTest: 45,
  secondMeaning: 33,
  comparison: 42,
  takeaway: 30,
} as const;

export const confusingWordTotalFrames = Object.values(
  confusingWordDurations,
).reduce((sum, duration) => sum + duration, 0);
