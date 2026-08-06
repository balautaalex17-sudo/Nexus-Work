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
  voiceoverFile: z.string().min(1),
  showSafeArea: z.boolean(),
});

export type ConfusingWordContrastProps = z.infer<
  typeof confusingWordContrastSchema
>;

export const confusingWordDurations = {
  hook: 69,
  similarity: 51,
  firstTest: 104,
  firstMeaning: 42,
  secondTest: 124,
  secondMeaning: 42,
  comparison: 156,
  takeaway: 60,
} as const;

export const confusingWordVoiceoverCues = {
  opening: { from: 9, trimBefore: 0, trimAfter: 215 },
  economical: { from: 287, trimBefore: 215, trimAfter: 315 },
  comparison: { from: 435, trimBefore: 315, trimAfter: 464 },
} as const;

export const confusingWordTotalFrames = Object.values(
  confusingWordDurations,
).reduce((sum, duration) => sum + duration, 0);
