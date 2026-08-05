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
  hook: 36,
  exposure: 39,
  recognition: 36,
  failure: 42,
  distinction: 33,
  retrieval: 54,
  context: 30,
  takeaway: 36,
} as const;

export const recognitionRecallTotalFrames = Object.values(
  recognitionRecallDurations,
).reduce((sum, duration) => sum + duration, 0);
