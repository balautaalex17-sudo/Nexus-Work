import { z } from "zod";

export const needntHaveSchema = z.object({
  needntSentence: z.string().min(1),
  didntNeedSentence: z.string().min(1),
  contextLine: z.string().min(1),
  voiceoverFile: z.string().min(1),
  showSafeArea: z.boolean(),
});

export type NeedntHaveProps = z.infer<typeof needntHaveSchema>;

export const needntHaveDefaults: NeedntHaveProps = {
  needntSentence: "You needn’t have bought any food.",
  didntNeedSentence: "You didn’t need to buy any food.",
  contextLine: "Dinner was already covered.",
  voiceoverFile: "audio/neednt-have-eliza-voiceover.mp3",
  showSafeArea: false,
};

export const needntHaveDurations = {
  hook: 50,
  setup: 45,
  needntHave: 108,
  reset: 11,
  didntNeedTo: 126,
  comparison: 100,
  quickCheck: 249,
  takeaway: 121,
} as const;

export const needntHaveSceneStarts = {
  hook: 0,
  setup: needntHaveDurations.hook,
  needntHave: needntHaveDurations.hook + needntHaveDurations.setup,
  reset:
    needntHaveDurations.hook +
    needntHaveDurations.setup +
    needntHaveDurations.needntHave,
  didntNeedTo:
    needntHaveDurations.hook +
    needntHaveDurations.setup +
    needntHaveDurations.needntHave +
    needntHaveDurations.reset,
  comparison:
    needntHaveDurations.hook +
    needntHaveDurations.setup +
    needntHaveDurations.needntHave +
    needntHaveDurations.reset +
    needntHaveDurations.didntNeedTo,
  quickCheck:
    needntHaveDurations.hook +
    needntHaveDurations.setup +
    needntHaveDurations.needntHave +
    needntHaveDurations.reset +
    needntHaveDurations.didntNeedTo +
    needntHaveDurations.comparison,
  takeaway:
    needntHaveDurations.hook +
    needntHaveDurations.setup +
    needntHaveDurations.needntHave +
    needntHaveDurations.reset +
    needntHaveDurations.didntNeedTo +
    needntHaveDurations.comparison +
    needntHaveDurations.quickCheck,
} as const;

export const needntHaveTotalFrames = Object.values(needntHaveDurations).reduce(
  (total, duration) => total + duration,
  0,
);
