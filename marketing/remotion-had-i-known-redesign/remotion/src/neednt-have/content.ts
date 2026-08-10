import { z } from "zod";

export const needntHaveSchema = z.object({
  needntSentence: z.string().min(1),
  didntNeedSentence: z.string().min(1),
  contextLine: z.string().min(1),
  voiceoverFiles: z.object({
    hook: z.string().min(1),
    setup: z.string().min(1),
    needntHave: z.string().min(1),
    didntNeedTo: z.string().min(1),
    comparison: z.string().min(1),
    quickCheckQuestion: z.string().min(1),
    quickCheckAnswer: z.string().min(1),
    takeaway: z.string().min(1),
  }),
  showSafeArea: z.boolean(),
});

export type NeedntHaveProps = z.infer<typeof needntHaveSchema>;

export const needntHaveDefaults: NeedntHaveProps = {
  needntSentence: "You needn’t have bought any food.",
  didntNeedSentence: "You didn’t need to buy any food.",
  contextLine: "Dinner was already covered.",
  voiceoverFiles: {
    hook: "audio/neednt-have-jessica-vo-hook.mp3",
    setup: "audio/neednt-have-jessica-vo-setup.mp3",
    needntHave: "audio/neednt-have-jessica-vo-neednt-have.mp3",
    didntNeedTo: "audio/neednt-have-jessica-vo-didnt-need-to.mp3",
    comparison: "audio/neednt-have-jessica-vo-comparison.mp3",
    quickCheckQuestion: "audio/neednt-have-jessica-vo-check-question.mp3",
    quickCheckAnswer: "audio/neednt-have-jessica-vo-check-answer.mp3",
    takeaway: "audio/neednt-have-jessica-vo-takeaway.mp3",
  },
  showSafeArea: false,
};

export const needntHaveDurations = {
  hook: 108,
  setup: 87,
  needntHave: 183,
  reset: 30,
  didntNeedTo: 216,
  comparison: 168,
  quickCheck: 204,
  takeaway: 234,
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

export const needntHaveVoiceoverCues = {
  hook: needntHaveSceneStarts.hook + 4,
  setup: needntHaveSceneStarts.setup + 6,
  needntHave: needntHaveSceneStarts.needntHave + 8,
  didntNeedTo: needntHaveSceneStarts.didntNeedTo + 8,
  comparison: needntHaveSceneStarts.comparison + 8,
  quickCheckQuestion: needntHaveSceneStarts.quickCheck + 8,
  quickCheckAnswer: needntHaveSceneStarts.quickCheck + 136,
  takeaway: needntHaveSceneStarts.takeaway + 8,
} as const;

export const needntHaveTotalFrames = Object.values(needntHaveDurations).reduce(
  (total, duration) => total + duration,
  0,
);
