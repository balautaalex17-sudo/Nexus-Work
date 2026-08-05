import { z } from "zod";

export const connectedSpeechSchema = z.object({
  writtenSentence: z.string(),
  spokenSentence: z.string(),
  optionALead: z.string(),
  optionAFocus: z.string(),
  optionATail: z.string(),
  optionBLead: z.string(),
  optionBFocus: z.string(),
  optionBTail: z.string(),
  fragments: z.tuple([
    z.string(),
    z.string(),
    z.string(),
    z.string(),
    z.string(),
  ]),
  grammarFirst: z.string(),
  grammarSecond: z.string(),
  contraction: z.string(),
  followingWord: z.string(),
  fullAudioFile: z.string(),
  targetAudioFile: z.string(),
  voiceoverAudioFiles: z.object({
    listen: z.string(),
    choice: z.string(),
    decode: z.string(),
    explanation: z.string(),
  }),
  showSafeArea: z.boolean(),
});

export type ConnectedSpeechProps = z.infer<typeof connectedSpeechSchema>;
