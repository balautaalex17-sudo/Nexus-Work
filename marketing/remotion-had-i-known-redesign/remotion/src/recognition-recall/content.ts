import { z } from "zod";

export const recognitionRecallSchema = z.object({
  word: z.string().min(1),
  definition: z.string().min(1),
  primarySentenceLead: z.string().min(1),
  secondarySentenceLead: z.string().min(1),
  secondaryCollocation: z.string().min(1),
  retrievalCues: z.tuple([z.string(), z.string(), z.string()]),
  showSafeArea: z.boolean(),
});

export type RecognitionRecallProps = z.infer<
  typeof recognitionRecallSchema
>;

export const recognitionRecallDurations = {
  hook: 108,
  exposure: 78,
  recognition: 68,
  failure: 74,
  distinction: 74,
  retrieval: 196,
  context: 65,
  takeaway: 105,
} as const;

export const recognitionRecallTotalFrames = Object.values(
  recognitionRecallDurations,
).reduce((sum, duration) => sum + duration, 0);
